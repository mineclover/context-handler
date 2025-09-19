// Claude Code Hooks Desktop App - Tauri Backend
use tauri::{Manager, WebviewWindow};
use std::sync::Arc;
use tokio::sync::Mutex;

pub mod models;
pub mod handlers;

// HTTP server state
struct AppState {
    server_handle: Arc<Mutex<Option<tokio::task::JoinHandle<()>>>>,
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn start_api_server(window: WebviewWindow) -> Result<String, String> {
    let app_state = window.state::<AppState>();
    let mut server_handle = app_state.server_handle.lock().await;

    if server_handle.is_some() {
        return Ok("API server is already running".to_string());
    }

    // Use default port 3030 for now (can be made configurable later)
    let port = 3030u16;
    let host = [127, 0, 0, 1];

    println!("Starting API server on http://127.0.0.1:{}", port);
    let api = handlers::create_api_server();

    let handle = tokio::spawn(async move {
        println!("API server binding to 127.0.0.1:{}", port);
        warp::serve(api)
            .run((host, port))
            .await;
        println!("API server stopped");
    });

    // Small delay to ensure server starts
    tokio::time::sleep(tokio::time::Duration::from_millis(200)).await;

    *server_handle = Some(handle);

    Ok(format!("API server started on http://127.0.0.1:{}", port))
}

#[tauri::command]
async fn stop_api_server(window: WebviewWindow) -> Result<String, String> {
    let app_state = window.state::<AppState>();
    let mut server_handle = app_state.server_handle.lock().await;

    if let Some(handle) = server_handle.take() {
        handle.abort();
        Ok("API server stopped".to_string())
    } else {
        Ok("API server was not running".to_string())
    }
}

#[tauri::command]
async fn get_server_status(window: WebviewWindow) -> Result<String, String> {
    let app_state = window.state::<AppState>();
    let server_handle = app_state.server_handle.lock().await;

    match &*server_handle {
        Some(handle) if !handle.is_finished() => Ok("running".to_string()),
        Some(_) => Ok("stopped".to_string()),
        None => Ok("not_started".to_string()),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .manage(AppState {
            server_handle: Arc::new(Mutex::new(None)),
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            start_api_server,
            stop_api_server,
            get_server_status
        ])
        .setup(|app| {
            // Auto-start API server for development
            println!("Tauri setup completed - Starting API server automatically for development");

            let app_state = app.state::<AppState>();
            let port = 3030u16;
            let host = [127, 0, 0, 1];

            println!("Starting API server on http://127.0.0.1:{}", port);
            let api = handlers::create_api_server();

            // Spawn the server in a new thread to avoid blocking setup
            let handle = std::thread::spawn(move || {
                let rt = tokio::runtime::Runtime::new().unwrap();
                rt.block_on(async {
                    println!("API server binding to 127.0.0.1:{}", port);
                    warp::serve(api)
                        .run((host, port))
                        .await;
                    println!("API server stopped");
                });
            });

            println!("API server thread started successfully");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
