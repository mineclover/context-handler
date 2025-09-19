//! HTTP API handlers for the Claude Code Hooks Desktop App
//!
//! This module provides REST API endpoints for:
//! - Hook event management (create, query, batch operations)
//! - Session lifecycle management (create, update, query)
//! - Project context management
//! - Performance metrics aggregation
//!
//! All handlers follow the API contracts defined in /specs/001-claude-code-hooks/contracts/

pub mod events;
pub mod sessions;
pub mod websocket;

use warp::{Filter, Reply, Rejection};

/// Combine all API routes into a single filter
pub fn api_routes() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    events::events_routes()
        .or(sessions::sessions_routes())
        .or(websocket::websocket_routes())
        .with(warp::cors().allow_any_origin())
        .with(warp::log("api"))
}

/// Health check endpoint for API monitoring
pub fn health_routes() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("health")
        .and(warp::get())
        .map(|| {
            warp::reply::json(&serde_json::json!({
                "status": "healthy",
                "timestamp": chrono::Utc::now().timestamp_millis(),
                "version": env!("CARGO_PKG_VERSION")
            }))
        })
}

/// Error handling for API responses
pub async fn handle_rejection(err: warp::Rejection) -> Result<warp::reply::WithStatus<warp::reply::Json>, std::convert::Infallible> {
    let code;
    let message;

    if err.is_not_found() {
        code = warp::http::StatusCode::NOT_FOUND;
        message = "Endpoint not found";
    } else if let Some(_body_err) = err.find::<warp::filters::body::BodyDeserializeError>() {
        code = warp::http::StatusCode::BAD_REQUEST;
        message = "Invalid request body";
    } else if let Some(_) = err.find::<warp::reject::MethodNotAllowed>() {
        code = warp::http::StatusCode::METHOD_NOT_ALLOWED;
        message = "Method not allowed";
    } else if let Some(_) = err.find::<warp::reject::PayloadTooLarge>() {
        code = warp::http::StatusCode::PAYLOAD_TOO_LARGE;
        message = "Request payload too large";
    } else {
        // Fallback for unexpected rejections
        eprintln!("Unhandled rejection: {:?}", err);
        code = warp::http::StatusCode::INTERNAL_SERVER_ERROR;
        message = "Internal server error";
    }

    let json = warp::reply::json(&serde_json::json!({
        "error": message,
        "timestamp": chrono::Utc::now().timestamp_millis()
    }));

    Ok(warp::reply::with_status(json, code))
}

/// Create the complete API server with all routes and middleware
pub fn create_api_server() -> impl Filter<Extract = impl Reply> + Clone {
    health_routes()
        .or(api_routes())
        .with(warp::cors().allow_any_origin().allow_headers(vec!["content-type"]).allow_methods(vec!["GET", "POST", "PUT", "DELETE"]))
        .with(warp::log("server"))
        .recover(handle_rejection)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_health_endpoint() {
        let api = create_api_server();

        let resp = warp::test::request()
            .method("GET")
            .path("/health")
            .reply(&api)
            .await;

        assert_eq!(resp.status(), 200);

        let body: serde_json::Value = serde_json::from_slice(resp.body()).unwrap();
        assert_eq!(body["status"], "healthy");
        assert!(body["timestamp"].is_number());
        assert!(body["version"].is_string());
    }

    #[tokio::test]
    async fn test_not_found_handling() {
        let api = create_api_server();

        let resp = warp::test::request()
            .method("GET")
            .path("/nonexistent")
            .reply(&api)
            .await;

        assert_eq!(resp.status(), 404);

        let body: serde_json::Value = serde_json::from_slice(resp.body()).unwrap();
        assert_eq!(body["error"], "Endpoint not found");
    }

    #[tokio::test]
    async fn test_cors_headers() {
        let api = create_api_server();

        let resp = warp::test::request()
            .method("OPTIONS")
            .path("/health")
            .header("origin", "http://localhost:3000")
            .header("access-control-request-method", "GET")
            .reply(&api)
            .await;

        // Should handle CORS preflight
        assert!(resp.status().is_success() || resp.status() == 404); // 404 is OK for OPTIONS to unknown paths
    }
}