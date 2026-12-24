# Basic test cases — adaptive question generation

These are manual acceptance tests for the assignment. Run them with a valid database and Gemini API key.

| ID | Scenario | Input / action | Expected result |
|---|---|---|---|
| TC-01 | Opening question | Start with Java, Full Stack Developer, INTERMEDIATE | API creates a unique session and returns one role-relevant question |
| TC-02 | Strong answer adaptation | Submit a technically correct, detailed answer; evaluation >= 70 | Evaluation is stored and next question difficulty/depth increases |
| TC-03 | Weak answer adaptation | Submit an incomplete or incorrect answer; evaluation < 70 | Evaluation is stored and next question is a simpler clarification/foundation question |
| TC-04 | Session isolation | Start two interviews with different student details | Each session has its own questions and answers; no cross-session data |
| TC-05 | Duplicate answer | Submit the same question ID twice | Second request returns HTTP 409 |
| TC-06 | Invalid request | Submit missing question ID or blank answer | API returns HTTP 400 with a readable validation message |
| TC-07 | Unknown session | Request an invalid session ID | API returns HTTP 404 |
| TC-08 | Final report | Answer at least one question and finish | Session status becomes COMPLETED; overall score, strengths and weak areas are returned |
| TC-09 | AI unavailable | Use invalid Gemini key or temporarily block network | API returns a readable error; application does not crash |
| TC-10 | Concurrent service check | Run k6 health endpoint test with VUS=500 | Capture actual HTTP failures, p95 latency and request count from k6 output |

## Notes
- TC-02 and TC-03 depend on the actual Gemini evaluation. For deterministic automated testing, mock `evaluateAnswer` and `generateQuestion` in a test environment.
- TC-10 is only a web-service concurrency smoke test. It does not establish that 500 complete Gemini-backed interviews can run within quota.
