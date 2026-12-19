# PulseWatch – Real-Time Service Health and Incident Monitoring System

## Project Overview

PulseWatch is a MERN-stack application designed to monitor the health of registered services using heartbeat signals.

It helps identify service failures, automatically detect missed heartbeats, create incidents, and track service recovery through an interactive dashboard.

The application uses automated backend monitoring and periodically refreshes the frontend to display updated service health information.

## Features

- **Service Registration:** Register services with configurable heartbeat intervals and timeout thresholds.
- **Heartbeat Monitoring:** Receive heartbeat signals using unique service tokens.
- **Automatic Health Detection:** Detect missed heartbeats and mark services as down.
- **Incident Management:** Automatically create incidents when services become unavailable.
- **Incident Resolution:** Resolve open incidents when a service sends a heartbeat again.
- **Service Status Tracking:** Display pending, healthy, and down statuses.
- **Dashboard Statistics:** View total services, healthy services, down services, and open incidents.
- **Incident History:** View incident descriptions, start times, resolution times, and statuses.
- **Automatic Refresh:** Refresh dashboard information periodically.

## Technology Stack

### Frontend
- React.js 19
- Vite
- JavaScript
- HTML5
- CSS3

### Backend
- Node.js
- Express.js 5
- MongoDB
- Mongoose
- Node-cron
- REST APIs

### Development and Testing
- VS Code
- Code0 VS Code Extension
- Git and GitHub
- ESLint
- Node.js Native Test Runner

## System Architecture

The application follows a client-server architecture.

1. The React frontend provides the monitoring dashboard.
2. The frontend communicates with the backend through REST APIs.
3. Express.js handles incoming API requests.
4. Controllers process service registration, heartbeat signals, and incident operations.
5. MongoDB stores service and incident information.
6. A Node-cron monitoring process checks service heartbeat timestamps every 5 seconds.
7. Services that exceed their timeout threshold are marked as down and an incident is created.
8. When a heartbeat is received again, the service becomes healthy and its open incident is resolved.
9. The frontend refreshes its monitoring information every 10 seconds.

## Project Structure

```text
PulseWatch/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── package.json
│   └── index.html
│
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── serviceController.js
│   │   ├── heartbeatController.js
│   │   └── incidentController.js
│   ├── models/
│   │   ├── Service.js
│   │   └── Incident.js
│   ├── routes/
│   │   ├── serviceRoutes.js
│   │   ├── heartbeatRoutes.js
│   │   └── incidentRoutes.js
│   ├── services/
│   │   └── monitoringService.js
│   ├── tests/
│   │   └── monitoringService.test.js
│   ├── server.js
│   └── package.json
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB database
- Git
- VS Code

### 1. Clone the Repository

```bash
git clone https://github.com/shirisha836/PulseWatch.git
cd PulseWatch
```

### 2. Configure the Backend

Navigate to the server folder:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Replace the MongoDB URI with your own connection string.

### 3. Start the Backend

From the server directory:

```bash
npm run dev
```

The backend runs on:

`http://localhost:5000`

### 4. Configure and Start the Frontend

Open another terminal and navigate to the client directory:

```bash
cd client
npm install
npm run dev
```

Open the application:

`http://localhost:5173`

Make sure the MongoDB database and backend server are running before using the dashboard.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/services` | Register a new service |
| GET | `/api/services` | Retrieve registered services |
| POST | `/api/heartbeats/:token` | Receive a heartbeat |
| GET | `/api/incidents` | Retrieve incident history |

### Example Heartbeat Workflow

A service sends a POST request to:

```text
/api/heartbeats/:token
```

The backend validates the token, updates the service heartbeat timestamp, marks the service as healthy, and resolves any open incident associated with that service.

## Monitoring and Incident Lifecycle

PulseWatch supports the following service lifecycle:

1. **Pending:** A newly registered service is waiting for its first heartbeat.
2. **Healthy:** A valid heartbeat has been received.
3. **Down:** The service has exceeded its configured timeout threshold.
4. **Incident Open:** An incident is automatically created when a service goes down.
5. **Incident Resolved:** The incident is resolved when the service sends another valid heartbeat.

The backend checks service health every 5 seconds using Node-cron.

## Testing and Verification

The backend automated tests are executed using Node.js's built-in test runner.

Run:

```bash
npm --prefix server test
```

The following scenarios were verified:

- Newly registered services start with pending status.
- Pending services become down after exceeding their timeout.
- Healthy services become down when heartbeats stop.
- Incident creation and resolution behaviour.
- Heartbeat recovery updates service status.
- Prevention of multiple open incidents for the same service.
- Monitoring overlap protection and database error handling.

**Automated test result:** 7 tests passed.

Additional manual testing verified the following workflow:

`Pending → Healthy → Down → Incident Open → Healthy → Incident Resolved`

Frontend verification:

```bash
npm --prefix client run build
npm --prefix client run lint
```

Both commands completed successfully.

## Code0 AI-Assisted Development

The Code0 VS Code Extension was used as an AI-assisted development tool during implementation.

The following activities involved Code0 assistance:

1. **Service Lifecycle Implementation:** Assisted with service status handling, including pending status and heartbeat timeout behaviour. The resulting behaviour was independently tested through the application.

2. **Automatic Monitoring:** Assisted with implementing scheduled heartbeat checks, timeout detection, and automatic service status updates. The monitoring workflow was manually verified.

3. **Incident Lifecycle Management:** Assisted with incident creation and resolution logic when services go down and recover.

4. **Duplicate Incident Prevention:** Assisted with implementing a database constraint to prevent multiple open incidents for the same service.

5. **Automated Testing:** Assisted with monitoring-related test implementation. The tests were executed using the Node.js test runner, with all 7 tests passing.

Code0 was used as a development assistant. Its implementation was checked through code inspection, automated tests, syntax checks, and manual API and frontend verification.

## Current Limitations

- Heartbeats can currently be triggered manually through the dashboard for demonstration.
- An external automated heartbeat agent is not included.
- The application is currently configured for local development.
- The monitoring overlap protection is designed for a single backend process; a multi-instance deployment would require distributed coordination.
- Authentication and role-based access control are not currently implemented.

## Future Improvements

- Integrate automated heartbeat agents.
- Add authentication and user management.
- Add email or notification alerts for service failures.
- Deploy the application to a cloud platform.
- Add monitoring analytics and historical uptime reports.

## GitHub Repository

[PulseWatch – GitHub](https://github.com/shirisha836/PulseWatch)

## Author

**P. Shirisha**

Developed as a MERN-stack software development project.
