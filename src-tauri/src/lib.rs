mod keyboard;
mod launchpad;

use keyboard::InputState;
use launchpad::LaunchpadState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(LaunchpadState::new())
        .manage(InputState::new())
        .invoke_handler(tauri::generate_handler![
            launchpad::connect_launchpad,
            launchpad::disconnect_launchpad,
            launchpad::is_connected,
            launchpad::light_grid_pad,
            launchpad::light_control_pad,
            keyboard::press_keybind,
            keyboard::release_keybind,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
