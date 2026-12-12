use std::sync::Mutex;

use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use tauri::State;

pub struct InputState {
    enigo: Mutex<Result<Enigo, String>>,
}

impl InputState {
    pub fn new() -> Self {
        Self {
            enigo: Mutex::new(Enigo::new(&Settings::default()).map_err(|error| error.to_string())),
        }
    }
}

#[tauri::command]
pub fn press_keybind(
    modifiers: Vec<String>,
    key: String,
    state: State<'_, InputState>,
) -> Result<(), String> {
    let modifiers = modifiers
        .iter()
        .map(|modifier| modifier_to_enigo(modifier))
        .collect::<Result<Vec<_>, _>>()?;
    let key = key_to_enigo(&key)?;
    let mut enigo_guard = state.enigo.lock().map_err(|error| error.to_string())?;
    let enigo = enigo_guard.as_mut().map_err(|error| error.clone())?;
    let mut pressed_count = 0;

    for modifier in &modifiers {
        if let Err(error) = enigo.key(modifier.clone(), Direction::Press) {
            for pressed_modifier in modifiers[..pressed_count].iter().rev() {
                let _ = enigo.key(pressed_modifier.clone(), Direction::Release);
            }
            return Err(error.to_string());
        }
        pressed_count += 1;
    }

    if let Err(error) = enigo.key(key.clone(), Direction::Press) {
        for modifier in modifiers.iter().rev() {
            let _ = enigo.key(modifier.clone(), Direction::Release);
        }
        return Err(error.to_string());
    }

    Ok(())
}

#[tauri::command]
pub fn release_keybind(
    modifiers: Vec<String>,
    key: String,
    state: State<'_, InputState>,
) -> Result<(), String> {
    let modifiers = modifiers
        .iter()
        .map(|modifier| modifier_to_enigo(modifier))
        .collect::<Result<Vec<_>, _>>()?;
    let key = key_to_enigo(&key)?;
    let mut enigo_guard = state.enigo.lock().map_err(|error| error.to_string())?;
    let enigo = enigo_guard.as_mut().map_err(|error| error.clone())?;
    let mut first_error = enigo
        .key(key, Direction::Release)
        .err()
        .map(|error| error.to_string());

    for modifier in modifiers.iter().rev() {
        if let Err(error) = enigo.key(modifier.clone(), Direction::Release) {
            if first_error.is_none() {
                first_error = Some(error.to_string());
            }
        }
    }

    first_error.map_or(Ok(()), Err)
}

fn modifier_to_enigo(modifier: &str) -> Result<Key, String> {
    match modifier.to_lowercase().as_str() {
        "control" | "ctrl" => Ok(Key::Control),
        "shift" => Ok(Key::Shift),
        "alt" => Ok(Key::Alt),
        "meta" | "super" => Ok(Key::Meta),
        _ => Err(format!("Unsupported modifier: {modifier}")),
    }
}

fn key_to_enigo(key_string: &str) -> Result<Key, String> {
    let key_string = key_string.to_lowercase();
    if key_string.len() == 1 {
        let character = key_string.chars().next().unwrap();
        return Ok(Key::Unicode(character));
    }

    match key_string.as_str() {
        "enter" => Ok(Key::Return),
        "space" => Ok(Key::Space),
        "shift" => Ok(Key::Shift),
        "control" | "ctrl" => Ok(Key::Control),
        "alt" => Ok(Key::Alt),
        "meta" | "super" => Ok(Key::Meta),
        "backspace" => Ok(Key::Backspace),
        "tab" => Ok(Key::Tab),
        "escape" => Ok(Key::Escape),
        "up" => Ok(Key::UpArrow),
        "down" => Ok(Key::DownArrow),
        "left" => Ok(Key::LeftArrow),
        "right" => Ok(Key::RightArrow),
        "f1" => Ok(Key::F1),
        "f2" => Ok(Key::F2),
        "f3" => Ok(Key::F3),
        "f4" => Ok(Key::F4),
        "f5" => Ok(Key::F5),
        "f6" => Ok(Key::F6),
        "f7" => Ok(Key::F7),
        "f8" => Ok(Key::F8),
        "f9" => Ok(Key::F9),
        "f10" => Ok(Key::F10),
        "f11" => Ok(Key::F11),
        "f12" => Ok(Key::F12),
        "f13" => Ok(Key::F13),
        "f14" => Ok(Key::F14),
        "f15" => Ok(Key::F15),
        "f16" => Ok(Key::F16),
        "insert" => Ok(Key::Insert),
        "delete" => Ok(Key::Delete),
        "home" => Ok(Key::Home),
        "end" => Ok(Key::End),
        "pageup" => Ok(Key::PageUp),
        "pagedown" => Ok(Key::PageDown),
        "capslock" => Ok(Key::CapsLock),
        "numlock" => Ok(Key::Numlock),
        "scrolllock" => Ok(Key::Scroll),
        "printscreen" => Ok(Key::PrintScr),
        _ => Err(format!("Unsupported key: {key_string}")),
    }
}
