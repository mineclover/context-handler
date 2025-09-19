use crate::models::sessions::*;
use serde_json::json;
use std::collections::HashMap;
use warp::{Filter, Reply, Rejection};
use uuid::Uuid;

/// Sessions API handlers implementation
/// POST /api/sessions - Create a new hook session
/// GET /api/sessions - Query hook sessions with filtering
/// PUT /api/sessions/{sessionId} - Update existing session

pub fn sessions_routes() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    post_session()
        .or(get_sessions())
        .or(put_session())
        .with(warp::cors().allow_any_origin())
        .with(warp::log("sessions_api"))
}

/// POST /api/sessions
fn post_session() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "sessions")
        .and(warp::post())
        .and(warp::body::json())
        .and_then(create_session)
}

/// GET /api/sessions
fn get_sessions() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "sessions")
        .and(warp::get())
        .and(warp::query::<HookSessionQuery>())
        .and_then(query_sessions)
}

/// PUT /api/sessions/{sessionId}
fn put_session() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "sessions" / Uuid)
        .and(warp::put())
        .and(warp::body::json())
        .and_then(update_session)
}

/// Handler for POST /api/sessions
async fn create_session(request: HookSessionRequest) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
    // Validate the request
    if let Err(validation_errors) = request.validate() {
        return Ok(warp::reply::with_status(
            warp::reply::json(&json!({
                "error": "Validation failed",
                "message": validation_errors.join(", "),
                "timestamp": chrono::Utc::now().timestamp_millis()
            })),
            warp::http::StatusCode::BAD_REQUEST,
        ));
    }

    // Convert to response (with generated ID and timestamp)
    let response = request.to_response();

    // TODO: Store in database/persistent storage
    // For now, just return the response for contract compliance

    Ok(warp::reply::with_status(
        warp::reply::json(&response),
        warp::http::StatusCode::CREATED,
    ))
}

/// Handler for GET /api/sessions
async fn query_sessions(query: HookSessionQuery) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
    // Validate query parameters
    if let Err(validation_errors) = query.validate() {
        return Ok(warp::reply::with_status(
            warp::reply::json(&json!({
                "error": "Invalid query parameters",
                "message": validation_errors.join(", "),
                "timestamp": chrono::Utc::now().timestamp_millis()
            })),
            warp::http::StatusCode::BAD_REQUEST,
        ));
    }

    // TODO: Query database with filters
    // For now, return empty results for contract compliance

    let response = HookSessionsResponse {
        sessions: vec![], // Empty for now
        total_count: 0,
    };

    // Add pagination metadata to match contract expectations
    let paginated_response = json!({
        "sessions": response.sessions,
        "total": response.total_count,
        "page": (query.get_offset() / query.get_limit()) + 1,
        "pageSize": query.get_limit()
    });

    Ok(warp::reply::with_status(
        warp::reply::json(&paginated_response),
        warp::http::StatusCode::OK,
    ))
}

/// Handler for PUT /api/sessions/{sessionId}
async fn update_session(
    session_id: Uuid,
    request: HookSessionUpdateRequest,
) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
    // TODO: Retrieve existing session from database
    // For now, create a mock session for validation
    let mock_existing_session = HookSessionResponse {
        id: session_id,
        project_id: Uuid::new_v4(),
        start_time: chrono::Utc::now().timestamp_millis() - 3600000, // 1 hour ago
        end_time: None,
        status: SessionStatus::Active,
        event_count: 5,
        error_count: 1,
        metadata: None,
    };

    // Validate the update request
    if let Err(validation_errors) = request.validate(&mock_existing_session) {
        return Ok(warp::reply::with_status(
            warp::reply::json(&json!({
                "error": "Update validation failed",
                "message": validation_errors.join(", "),
                "timestamp": chrono::Utc::now().timestamp_millis()
            })),
            warp::http::StatusCode::BAD_REQUEST,
        ));
    }

    // Apply the update
    let mut updated_session = mock_existing_session.clone();
    request.apply_to(&mut updated_session);

    // TODO: Save updated session to database

    Ok(warp::reply::with_status(
        warp::reply::json(&updated_session),
        warp::http::StatusCode::OK,
    ))
}

/// Helper functions for session management (will be extended with database integration)

/// In-memory session storage for testing (replace with database)
lazy_static::lazy_static! {
    static ref SESSION_STORAGE: std::sync::Mutex<HashMap<Uuid, HookSessionResponse>> =
        std::sync::Mutex::new(HashMap::new());
}

/// Store session in temporary storage (for testing)
pub fn store_session(session: HookSessionResponse) {
    let mut storage = SESSION_STORAGE.lock().unwrap();
    storage.insert(session.id, session);
}

/// Retrieve session from temporary storage (for testing)
pub fn get_session(session_id: Uuid) -> Option<HookSessionResponse> {
    let storage = SESSION_STORAGE.lock().unwrap();
    storage.get(&session_id).cloned()
}

/// Update session in temporary storage (for testing)
pub fn update_session_storage(session_id: Uuid, session: HookSessionResponse) -> bool {
    let mut storage = SESSION_STORAGE.lock().unwrap();
    if storage.contains_key(&session_id) {
        storage.insert(session_id, session);
        true
    } else {
        false
    }
}

/// List sessions for a project (for testing)
pub fn list_sessions_for_project(project_id: Uuid) -> Vec<HookSessionResponse> {
    let storage = SESSION_STORAGE.lock().unwrap();
    storage
        .values()
        .filter(|session| session.project_id == project_id)
        .cloned()
        .collect()
}

/// Clear all sessions (for testing cleanup)
pub fn clear_sessions() {
    let mut storage = SESSION_STORAGE.lock().unwrap();
    storage.clear();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_sessions_api_structure() {
        // Test that the API structure compiles and basic validation works
        let valid_session = HookSessionRequest {
            project_id: Uuid::new_v4(),
            metadata: Some(SessionMetadata {
                title: Some("Test Session".to_string()),
                description: Some("A test session".to_string()),
                tags: Some(vec!["test".to_string()]),
                git_branch: Some("main".to_string()),
                git_commit: Some("abc123".to_string()),
            }),
        };

        // Should validate successfully
        assert!(valid_session.validate().is_ok());

        // Convert to response
        let response = valid_session.to_response();
        assert_eq!(response.status, SessionStatus::Active);
        assert_eq!(response.event_count, 0);
        assert_eq!(response.error_count, 0);
    }

    #[tokio::test]
    async fn test_session_update_validation() {
        let existing_session = HookSessionResponse {
            id: Uuid::new_v4(),
            project_id: Uuid::new_v4(),
            start_time: 1000,
            end_time: None,
            status: SessionStatus::Active,
            event_count: 0,
            error_count: 0,
            metadata: None,
        };

        // Valid update
        let valid_update = HookSessionUpdateRequest {
            status: Some(SessionStatus::Completed),
            end_time: Some(2000),
            metadata: None,
        };

        assert!(valid_update.validate(&existing_session).is_ok());

        // Invalid update (end time before start time)
        let invalid_update = HookSessionUpdateRequest {
            status: Some(SessionStatus::Completed),
            end_time: Some(500),
            metadata: None,
        };

        assert!(invalid_update.validate(&existing_session).is_err());
    }

    #[tokio::test]
    async fn test_session_storage_operations() {
        // Clear any existing sessions
        clear_sessions();

        let project_id = Uuid::new_v4();
        let session = HookSessionResponse {
            id: Uuid::new_v4(),
            project_id,
            start_time: chrono::Utc::now().timestamp_millis(),
            end_time: None,
            status: SessionStatus::Active,
            event_count: 0,
            error_count: 0,
            metadata: None,
        };

        // Store session
        store_session(session.clone());

        // Retrieve session
        let retrieved = get_session(session.id);
        assert!(retrieved.is_some());
        assert_eq!(retrieved.unwrap().id, session.id);

        // List sessions for project
        let project_sessions = list_sessions_for_project(project_id);
        assert_eq!(project_sessions.len(), 1);
        assert_eq!(project_sessions[0].id, session.id);

        // Update session
        let mut updated_session = session.clone();
        updated_session.status = SessionStatus::Completed;
        updated_session.end_time = Some(chrono::Utc::now().timestamp_millis());

        assert!(update_session_storage(session.id, updated_session.clone()));

        // Verify update
        let retrieved_updated = get_session(session.id);
        assert!(retrieved_updated.is_some());
        assert_eq!(retrieved_updated.unwrap().status, SessionStatus::Completed);

        // Clear sessions
        clear_sessions();
        assert!(get_session(session.id).is_none());
    }
}