use serde_json::json;
use tokio_test;
use uuid::Uuid;

#[tokio::test]
async fn test_get_api_sessions_returns_project_sessions() {
    // This test MUST fail initially - no implementation exists yet
    let client = create_test_client().await;
    let project_id = Uuid::new_v4().to_string();

    // Seed some test sessions first
    seed_test_sessions(&client, &project_id).await;

    let response = client
        .get(&format!("http://localhost:3000/api/sessions?projectId={}", project_id))
        .send()
        .await
        .expect("Failed to send request");

    // Contract expectations
    assert_eq!(response.status(), 200, "Should return 200 OK");

    let response_body: serde_json::Value = response
        .json()
        .await
        .expect("Failed to parse response body");

    // Validate response schema matches SessionListResponse
    assert!(response_body["sessions"].is_array(), "Response should include sessions array");
    assert!(response_body["total"].as_i64().is_some(), "Response should include total count");
    assert!(response_body["page"].as_i64().is_some(), "Response should include page number");
    assert!(response_body["pageSize"].as_i64().is_some(), "Response should include page size");

    let sessions = response_body["sessions"].as_array().unwrap();
    assert!(sessions.len() > 0, "Should return some sessions for the project");

    // Validate session structure
    for session in sessions {
        assert!(session["id"].as_str().is_some(), "Session should have ID");
        assert!(session["projectId"].as_str().is_some(), "Session should have project ID");
        assert!(session["startTime"].as_i64().is_some(), "Session should have start time");
        assert!(session["status"].as_str().is_some(), "Session should have status");
        assert!(session["eventCount"].as_i64().is_some(), "Session should have event count");
        assert!(session["errorCount"].as_i64().is_some(), "Session should have error count");
    }
}

#[tokio::test]
async fn test_get_api_sessions_supports_status_filtering() {
    let client = create_test_client().await;
    let project_id = Uuid::new_v4().to_string();

    let response = client
        .get(&format!(
            "http://localhost:3000/api/sessions?projectId={}&status=active",
            project_id
        ))
        .send()
        .await
        .expect("Failed to send request");

    assert_eq!(response.status(), 200, "Should return 200 OK for status filtering");

    let response_body: serde_json::Value = response
        .json()
        .await
        .expect("Failed to parse response body");

    let sessions = response_body["sessions"].as_array().unwrap();
    for session in sessions {
        assert_eq!(session["status"].as_str().unwrap(), "active", "All sessions should match status filter");
    }
}

// Helper functions that will be implemented when we build the test infrastructure
async fn create_test_client() -> reqwest::Client {
    panic!("Test client not implemented yet - this test should fail in TDD approach");
}

async fn seed_test_sessions(client: &reqwest::Client, project_id: &str) {
    panic!("Test session seeding not implemented yet");
}