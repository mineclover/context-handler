use serde_json::json;
use std::collections::HashMap;
use tokio_test;
use uuid::Uuid;

#[tokio::test]
async fn test_post_api_events_creates_hook_event() {
    // This test MUST fail initially - no implementation exists yet
    let client = create_test_client().await;

    let hook_event_request = json!({
        "type": "start",
        "hookName": "user-prompt-submit",
        "projectId": Uuid::new_v4().to_string(),
        "sessionId": Uuid::new_v4().to_string(),
        "payload": {
            "toolName": "Edit",
            "input": "Update user authentication"
        },
        "metadata": {
            "version": "1.0.0",
            "environment": "development",
            "userId": "dev-user",
            "tags": ["authentication", "edit"]
        }
    });

    let response = client
        .post("http://localhost:3000/api/events")
        .json(&hook_event_request)
        .send()
        .await
        .expect("Failed to send request");

    // Contract expectations
    assert_eq!(response.status(), 201, "Should return 201 Created");

    let response_body: serde_json::Value = response
        .json()
        .await
        .expect("Failed to parse response body");

    // Validate response schema matches HookEventResponse
    assert!(response_body["id"].as_str().is_some(), "Response should include event ID");
    assert!(response_body["timestamp"].as_i64().is_some(), "Response should include timestamp");
    assert_eq!(response_body["type"], "start", "Response should preserve event type");
    assert_eq!(response_body["hookName"], "user-prompt-submit", "Response should preserve hook name");
    assert!(response_body["projectId"].as_str().is_some(), "Response should include project ID");
    assert!(response_body["sessionId"].as_str().is_some(), "Response should include session ID");
    assert!(response_body["payload"].is_object(), "Response should include payload object");
    assert!(response_body["metadata"].is_object(), "Response should include metadata object");
}

#[tokio::test]
async fn test_post_api_events_validates_required_fields() {
    let client = create_test_client().await;

    // Missing required field: type
    let invalid_request = json!({
        "hookName": "user-prompt-submit",
        "projectId": Uuid::new_v4().to_string(),
        "sessionId": Uuid::new_v4().to_string(),
        "payload": {}
    });

    let response = client
        .post("http://localhost:3000/api/events")
        .json(&invalid_request)
        .send()
        .await
        .expect("Failed to send request");

    assert_eq!(response.status(), 400, "Should return 400 Bad Request for missing required field");

    let error_response: serde_json::Value = response
        .json()
        .await
        .expect("Failed to parse error response");

    assert!(error_response["error"].as_str().is_some(), "Error response should include error field");
    assert!(error_response["message"].as_str().is_some(), "Error response should include message field");
    assert!(error_response["timestamp"].as_i64().is_some(), "Error response should include timestamp");
}

#[tokio::test]
async fn test_post_api_events_validates_event_type_enum() {
    let client = create_test_client().await;

    let invalid_type_request = json!({
        "type": "invalid_type",
        "hookName": "user-prompt-submit",
        "projectId": Uuid::new_v4().to_string(),
        "sessionId": Uuid::new_v4().to_string(),
        "payload": {}
    });

    let response = client
        .post("http://localhost:3000/api/events")
        .json(&invalid_type_request)
        .send()
        .await
        .expect("Failed to send request");

    assert_eq!(response.status(), 400, "Should return 400 for invalid event type");

    let error_response: serde_json::Value = response
        .json()
        .await
        .expect("Failed to parse error response");

    assert!(error_response["error"].as_str().unwrap().contains("type"), "Error should mention invalid type field");
}

// Helper function that will be implemented when we build the test client
async fn create_test_client() -> reqwest::Client {
    // This will fail until we implement the test server
    panic!("Test client not implemented yet - this test should fail in TDD approach");
}

#[cfg(test)]
mod test_setup {
    use super::*;

    // Test server setup functions - will be implemented after data models
    pub async fn start_test_server() -> String {
        unimplemented!("Test server not implemented yet");
    }

    pub async fn cleanup_test_data() {
        unimplemented!("Test cleanup not implemented yet");
    }
}