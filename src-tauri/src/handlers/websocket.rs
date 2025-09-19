use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tokio::sync::mpsc;
use warp::ws::{Message, WebSocket};
use warp::{Filter, Reply, Rejection};
use futures_util::{SinkExt, StreamExt};
use serde_json::json;
use uuid::Uuid;

use crate::models::events::HookEventResponse;

// 클라이언트 연결 관리
type Clients = Arc<Mutex<HashMap<String, mpsc::UnboundedSender<Result<Message, warp::Error>>>>>;

lazy_static::lazy_static! {
    static ref WS_CLIENTS: Clients = Arc::new(Mutex::new(HashMap::new()));
}

/// WebSocket 라우트
pub fn websocket_routes() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path("api")
        .and(warp::path("ws"))
        .and(warp::path("events"))
        .and(warp::ws())
        .and(with_clients(WS_CLIENTS.clone()))
        .and_then(ws_handler)
}

fn with_clients(clients: Clients) -> impl Filter<Extract = (Clients,), Error = std::convert::Infallible> + Clone {
    warp::any().map(move || clients.clone())
}

async fn ws_handler(ws: warp::ws::Ws, clients: Clients) -> Result<impl Reply, Rejection> {
    Ok(ws.on_upgrade(move |socket| client_connection(socket, clients)))
}

async fn client_connection(ws: WebSocket, clients: Clients) {
    let client_id = Uuid::new_v4().to_string();
    let (mut ws_sender, mut ws_receiver) = ws.split();
    let (tx, mut rx) = mpsc::unbounded_channel();

    // 클라이언트 등록
    {
        let mut clients_guard = clients.lock().unwrap();
        clients_guard.insert(client_id.clone(), tx);
    }

    println!("WebSocket client connected: {}", client_id);

    // 메시지 전송 태스크
    let client_id_clone = client_id.clone();
    let send_task = tokio::spawn(async move {
        while let Some(result) = rx.recv().await {
            match result {
                Ok(msg) => {
                    if ws_sender.send(msg).await.is_err() {
                        break;
                    }
                }
                Err(_) => break,
            }
        }
    });

    // 메시지 수신 태스크
    let clients_clone = clients.clone();
    let client_id_clone2 = client_id.clone();
    let receive_task = tokio::spawn(async move {
        while let Some(result) = ws_receiver.next().await {
            match result {
                Ok(msg) => {
                    if msg.is_text() || msg.is_binary() {
                        if let Ok(text) = msg.to_str() {
                            handle_client_message(&client_id_clone2, text, &clients_clone).await;
                        }
                    }
                },
                Err(e) => {
                    eprintln!("WebSocket error for client {}: {:?}", client_id_clone2, e);
                    break;
                }
            }
        }
    });

    // 태스크 완료까지 대기
    tokio::select! {
        _ = send_task => {},
        _ = receive_task => {},
    }

    // 클라이언트 연결 해제
    {
        let mut clients_guard = clients.lock().unwrap();
        clients_guard.remove(&client_id);
    }

    println!("WebSocket client disconnected: {}", client_id);
}

async fn handle_client_message(client_id: &str, message: &str, clients: &Clients) {
    match serde_json::from_str::<serde_json::Value>(message) {
        Ok(data) => {
            if let Some(msg_type) = data.get("type").and_then(|v| v.as_str()) {
                match msg_type {
                    "subscribe" => {
                        let project_id = data.get("projectId").and_then(|v| v.as_str()).unwrap_or("all");
                        println!("Client {} subscribed to project: {}", client_id, project_id);

                        // 구독 확인 메시지 전송
                        let response = json!({
                            "type": "subscription_confirmed",
                            "projectId": project_id
                        });

                        send_to_client(client_id, &response.to_string(), clients).await;
                    },
                    "unsubscribe" => {
                        let project_id = data.get("projectId").and_then(|v| v.as_str()).unwrap_or("all");
                        println!("Client {} unsubscribed from project: {}", client_id, project_id);
                    },
                    "ping" => {
                        let response = json!({
                            "type": "pong",
                            "timestamp": chrono::Utc::now().timestamp_millis()
                        });
                        send_to_client(client_id, &response.to_string(), clients).await;
                    },
                    _ => {
                        println!("Unknown message type from client {}: {}", client_id, msg_type);
                    }
                }
            }
        },
        Err(e) => {
            eprintln!("Failed to parse message from client {}: {:?}", client_id, e);
        }
    }
}

async fn send_to_client(client_id: &str, message: &str, clients: &Clients) {
    let clients_guard = clients.lock().unwrap();
    if let Some(sender) = clients_guard.get(client_id) {
        let _ = sender.send(Ok(Message::text(message)));
    }
}

/// 모든 클라이언트에게 이벤트 브로드캐스트
pub fn broadcast_event(event: &HookEventResponse) {
    let message = json!({
        "type": "event",
        "payload": event
    });

    let message_text = message.to_string();
    let clients_guard = WS_CLIENTS.lock().unwrap();

    for (client_id, sender) in clients_guard.iter() {
        if let Err(_) = sender.send(Ok(Message::text(message_text.clone()))) {
            println!("Failed to send message to client: {}", client_id);
        }
    }
}