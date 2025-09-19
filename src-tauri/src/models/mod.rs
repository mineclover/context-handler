//! Data models for the Claude Code Hooks Desktop App
//!
//! This module contains all the data structures used for API requests and responses,
//! following the OpenAPI specification defined in the contracts.

pub mod events;
pub mod sessions;
pub mod projects;

// Re-export commonly used types
pub use events::{
    HookEventRequest, HookEventResponse, HookEventType, HookEventMetadata,
    BatchEventRequest, BatchEventResponse, HookEventsResponse, HookEventQuery
};

pub use sessions::{
    HookSessionRequest, HookSessionResponse, HookSessionUpdateRequest,
    HookSessionsResponse, SessionMetadata, HookSessionQuery, SessionStatus
};

pub use projects::{
    ProjectRequest, ProjectResponse, ProjectsResponse
};

/// Common error response structure used across all endpoints
#[derive(Debug, serde::Serialize, serde::Deserialize)]
pub struct ErrorResponse {
    pub error: String,
    pub message: String,
    pub timestamp: i64,
}

impl ErrorResponse {
    pub fn new(error: &str, message: &str) -> Self {
        Self {
            error: error.to_string(),
            message: message.to_string(),
            timestamp: chrono::Utc::now().timestamp_millis(),
        }
    }

    pub fn bad_request(message: &str) -> Self {
        Self::new("bad_request", message)
    }

    pub fn not_found(message: &str) -> Self {
        Self::new("not_found", message)
    }

    pub fn internal_error(message: &str) -> Self {
        Self::new("internal_server_error", message)
    }

    pub fn validation_error(errors: &[String]) -> Self {
        let message = errors.join("; ");
        Self::new("validation_error", &message)
    }
}