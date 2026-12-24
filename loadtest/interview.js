import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  scenarios: {
    concurrent_students: {
      executor: "constant-vus",
      vus: Number(__ENV.VUS || 500),
      duration: __ENV.DURATION || "1m",
      gracefulStop: "30s"
    }
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<5000"]
  }
};

export default function () {
  const health = http.get(`${BASE_URL}/api/health`);
  check(health, { "health endpoint returns 200": r => r.status === 200 });
  sleep(1);
}
