use crate::models::events::*;
use serde_json::json;
use warp::{Filter, Reply, Rejection};
use std::sync::{Arc, Mutex};
use lazy_static::lazy_static;

// Simple in-memory storage for events
lazy_static! {
    static ref EVENTS_STORAGE: Arc<Mutex<Vec<HookEventResponse>>> = Arc::new(Mutex::new(Vec::new()));
}

/// Events API handlers implementation
/// POST /api/events - Create a single hook event
/// GET /api/events - Query hook events with filtering
/// POST /api/events/batch - Create multiple hook events

pub fn events_routes() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    post_event()
        .or(get_events())
        .or(post_batch_events())
        .with(warp::cors().allow_any_origin())
        .with(warp::log("events_api"))
}

/// POST /api/events
fn post_event() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "events")
        .and(warp::post())
        .and(warp::body::json())
        .and_then(create_event)
}

/// GET /api/events
fn get_events() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "events")
        .and(warp::get())
        .and(warp::query::<HookEventQuery>())
        .and_then(query_events)
}

/// POST /api/events/batch
fn post_batch_events() -> impl Filter<Extract = impl Reply, Error = Rejection> + Clone {
    warp::path!("api" / "events" / "batch")
        .and(warp::post())
        .and(warp::body::json())
        .and_then(create_batch_events)
}

/// Handler for POST /api/events
async fn create_event(request: HookEventRequest) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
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

    // Store in memory
    {
        let mut storage = EVENTS_STORAGE.lock().unwrap();
        storage.push(response.clone());
        // Keep only the last 1000 events to prevent memory issues
        if storage.len() > 1000 {
            storage.remove(0);
        }
    }

    println!("Event stored: {:?} - {}", response.event_type, response.hook_name);

    // Note: Real-time updates are handled via REST API polling

    Ok(warp::reply::with_status(
        warp::reply::json(&response),
        warp::http::StatusCode::CREATED,
    ))
}

/// Handler for GET /api/events
async fn query_events(query: HookEventQuery) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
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

    // Get events from memory storage
    let storage = EVENTS_STORAGE.lock().unwrap();
    let mut filtered_events: Vec<HookEventResponse> = storage.clone();

    // Apply filters
    if let Some(hook_name) = &query.hook_name {
        filtered_events.retain(|event| event.hook_name.contains(hook_name));
    }

    if let Some(project_id) = query.project_id {
        filtered_events.retain(|event| event.project_id == project_id);
    }

    if let Some(session_id) = query.session_id {
        filtered_events.retain(|event| event.session_id == session_id);
    }

    if let Some(start_time) = query.start_time {
        filtered_events.retain(|event| event.timestamp >= start_time);
    }

    if let Some(end_time) = query.end_time {
        filtered_events.retain(|event| event.timestamp <= end_time);
    }

    // Sort by timestamp (newest first)
    filtered_events.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));

    // Apply pagination
    let total_count = filtered_events.len() as i32;
    let offset = query.get_offset() as usize;
    let limit = query.get_limit() as usize;

    let paginated_events = if offset >= filtered_events.len() {
        vec![]
    } else {
        let end = std::cmp::min(offset + limit, filtered_events.len());
        filtered_events[offset..end].to_vec()
    };

    let has_more = total_count > (offset as i32 + paginated_events.len() as i32);

    let response = HookEventsResponse {
        events: paginated_events,
        total_count,
        has_more,
    };

    // Add pagination metadata to match contract expectations
    let paginated_response = json!({
        "events": response.events,
        "total": response.total_count,
        "page": (query.get_offset() / query.get_limit()) + 1,
        "pageSize": query.get_limit()
    });

    Ok(warp::reply::with_status(
        warp::reply::json(&paginated_response),
        warp::http::StatusCode::OK,
    ))
}

/// Handler for POST /api/events/batch
async fn create_batch_events(request: BatchEventRequest) -> Result<warp::reply::WithStatus<warp::reply::Json>, warp::Rejection> {
    // Validate batch request
    if let Err(validation_errors) = request.validate() {
        let status_code = if request.events.len() > 1000 {
            warp::http::StatusCode::PAYLOAD_TOO_LARGE
        } else {
            warp::http::StatusCode::BAD_REQUEST
        };

        return Ok(warp::reply::with_status(
            warp::reply::json(&json!({
                "error": "Batch validation failed",
                "message": validation_errors.join(", "),
                "timestamp": chrono::Utc::now().timestamp_millis()
            })),
            status_code,
        ));
    }

    // Process each event individually
    let mut created_events = Vec::new();
    let mut failed_events = Vec::new();

    for (index, event) in request.events.iter().enumerate() {
        match event.validate() {
            Ok(()) => {
                // Convert to response
                let event_response = event.to_response();

                // Store in memory
                {
                    let mut storage = EVENTS_STORAGE.lock().unwrap();
                    storage.push(event_response.clone());
                    // Keep only the last 1000 events to prevent memory issues
                    if storage.len() > 1000 {
                        storage.remove(0);
                    }
                }

                // Note: Real-time updates are handled via REST API polling

                created_events.push(event_response);
            }
            Err(errors) => {
                failed_events.push(json!({
                    "index": index,
                    "error": errors.join(", ")
                }));
            }
        }
    }

    // Return batch response matching contract
    let response = json!({
        "created": created_events,
        "failed": failed_events,
        "totalCreated": created_events.len(),
        "totalFailed": failed_events.len()
    });

    Ok(warp::reply::with_status(
        warp::reply::json(&response),
        warp::http::StatusCode::CREATED,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use uuid::Uuid;

    #[tokio::test]
    async fn test_events_api_structure() {
        // Test that the API structure compiles and basic validation works
        let valid_event = HookEventRequest {
            event_type: HookEventType::Start,
            hook_name: "test-hook".to_string(),
            project_id: Uuid::new_v4(),
            session_id: Uuid::new_v4(),
            duration: None,
            success: None,
            payload: HashMap::new(),
            metadata: None,
        };

        // Should validate successfully
        assert!(valid_event.validate().is_ok());

        // Convert to response
        let response = valid_event.to_response();
        assert_eq!(response.hook_name, "test-hook");
        assert_eq!(response.event_type, HookEventType::Start);
    }

    #[tokio::test]
    async fn test_batch_request_processing() {
        let event1 = HookEventRequest {
            event_type: HookEventType::Start,
            hook_name: "hook1".to_string(),
            project_id: Uuid::new_v4(),
            session_id: Uuid::new_v4(),
            duration: None,
            success: None,
            payload: HashMap::new(),
            metadata: None,
        };

        let event2 = HookEventRequest {
            event_type: HookEventType::Complete,
            hook_name: "hook2".to_string(),
            project_id: Uuid::new_v4(),
            session_id: Uuid::new_v4(),
            duration: Some(1500),
            success: Some(true),
            payload: HashMap::new(),
            metadata: None,
        };

        let batch = BatchEventRequest {
            events: vec![event1, event2],
        };

        // Should validate successfully
        assert!(batch.validate().is_ok());
    }
}