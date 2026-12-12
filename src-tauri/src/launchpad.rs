use std::sync::Mutex;

use launchy::launchpad_mini::{Button, Color, Input, Output};
use launchy::mini::Message;
use launchy::{InputDevice, InputDeviceHandler, OutputDevice};
use serde::Serialize;
use tauri::{AppHandle, Emitter, State};

#[derive(Default)]
struct LaunchpadDevices {
    output: Option<Output>,
    input: Option<InputDeviceHandler>,
}

pub struct LaunchpadState {
    devices: Mutex<LaunchpadDevices>,
}

impl LaunchpadState {
    pub fn new() -> Self {
        Self {
            devices: Mutex::new(LaunchpadDevices::default()),
        }
    }
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ControlButtonPos {
    index: u8,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct GridButtonPos {
    x: u8,
    y: u8,
}

#[tauri::command]
pub fn connect_launchpad(
    app_handle: AppHandle,
    state: State<'_, LaunchpadState>,
) -> Result<(), String> {
    let mut devices = state.devices.lock().map_err(|error| error.to_string())?;
    devices.input = None;
    devices.output = None;

    let mut output = Output::guess().map_err(|error| error.to_string())?;
    let input = Input::guess(move |message| match message {
        Message::Press { button } => {
            if button.is_top_control_button() {
                let _ = app_handle.emit(
                    "control-button-pressed",
                    ControlButtonPos {
                        index: button.abs_x(),
                    },
                );
            } else if button.is_main_grid_button() || button.is_scene_launch_button() {
                let _ = app_handle.emit(
                    "button-pressed",
                    GridButtonPos {
                        x: button.abs_x(),
                        y: button.abs_y() - 1,
                    },
                );
            }
        }
        Message::Release { button } => {
            if button.is_top_control_button() {
                let _ = app_handle.emit(
                    "control-button-released",
                    ControlButtonPos {
                        index: button.abs_x(),
                    },
                );
            } else if button.is_main_grid_button() || button.is_scene_launch_button() {
                let _ = app_handle.emit(
                    "button-released",
                    GridButtonPos {
                        x: button.abs_x(),
                        y: button.abs_y() - 1,
                    },
                );
            }
        }
        _ => {}
    })
    .map_err(|error| error.to_string())?;

    output
        .request_device_inquiry(launchy::s::DeviceIdQuery::Any)
        .map_err(|error| error.to_string())?;

    devices.output = Some(output);
    devices.input = Some(input);
    Ok(())
}

#[tauri::command]
pub fn disconnect_launchpad(state: State<'_, LaunchpadState>) -> Result<(), String> {
    let mut devices = state.devices.lock().map_err(|error| error.to_string())?;
    devices.input = None;
    devices.output = None;
    Ok(())
}

#[tauri::command]
pub fn is_connected(state: State<'_, LaunchpadState>) -> bool {
    let mut devices = match state.devices.lock() {
        Ok(devices) => devices,
        Err(error) => {
            eprintln!("Failed to acquire Launchpad state lock: {error}");
            return false;
        }
    };

    if devices.input.is_none() {
        return false;
    }

    devices.output.as_mut().is_some_and(|output| {
        output
            .request_device_inquiry(launchy::s::DeviceIdQuery::Any)
            .is_ok()
    })
}

#[tauri::command]
pub fn light_grid_pad(
    x: u8,
    y: u8,
    color: &str,
    state: State<'_, LaunchpadState>,
) -> Result<(), String> {
    let color = string_to_color(color)?;
    let mut devices = state.devices.lock().map_err(|error| error.to_string())?;
    let output = devices
        .output
        .as_mut()
        .ok_or_else(|| "Not connected to Launchpad".to_string())?;
    output
        .light(Button::GridButton { x, y }, color)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn light_control_pad(
    index: u8,
    color: &str,
    state: State<'_, LaunchpadState>,
) -> Result<(), String> {
    let color = string_to_color(color)?;
    let mut devices = state.devices.lock().map_err(|error| error.to_string())?;
    let output = devices
        .output
        .as_mut()
        .ok_or_else(|| "Not connected to Launchpad".to_string())?;
    output
        .light(Button::ControlButton { index }, color)
        .map_err(|error| error.to_string())
}

fn string_to_color(color_str: &str) -> Result<Color, String> {
    match color_str {
        "off" => Ok(Color::OFF),
        "red" => Ok(Color::RED),
        "green" => Ok(Color::GREEN),
        "amber" => Ok(Color::AMBER),
        "dim_green" => Ok(Color::DIM_GREEN),
        "dim_red" => Ok(Color::DIM_RED),
        "orange" => Ok(Color::ORANGE),
        "yellow" => Ok(Color::YELLOW),
        _ => Err(format!("Invalid pad color: {color_str}")),
    }
}
