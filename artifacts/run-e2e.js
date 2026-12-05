#!/usr/bin/env node
"use strict";

// One-command benchmark runner: seed MongoDB, start NodeGoat, run Cypress.
// MongoDB must be reachable through MONGODB_URI (default: localhost:27017).

const { spawn } = require("child_process");
const http = require("http");
const path = require("path");
const { port, hostName } = require("../config/env/all");

const ROOT = path.resolve(__dirname, "..");
const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/nodegoat";
const APP_URL = `http://${hostName}:${port}`;

const run = (command, args, env = {}) => new Promise((resolve, reject) => {
    const child = spawn(command, args, {
        cwd: ROOT,
        env: { ...process.env, ...env },
        stdio: "inherit"
    });
    child.on("error", reject);
    child.on("close", (code, signal) => {
        if (code === 0) resolve();
        else reject(new Error(`${command} ${args.join(" ")} failed (${signal || code})`));
    });
});

const waitForApp = (timeoutMs = 30000) => new Promise((resolve, reject) => {
    const started = Date.now();
    const attempt = () => {
        const req = http.get(`${APP_URL}/login`, (res) => {
            res.resume();
            resolve();
        });
        req.on("error", () => {
            if (Date.now() - started >= timeoutMs) {
                reject(new Error(`NodeGoat did not start on ${APP_URL}`));
            } else {
                setTimeout(attempt, 500);
            }
        });
        req.setTimeout(1000, () => req.destroy(new Error("timeout")));
    };
    attempt();
});

const startApp = () => {
    const child = spawn(process.execPath, ["server.js"], {
        cwd: ROOT,
        env: { ...process.env, NODE_ENV: "test", MONGODB_URI: MONGO_URI },
        stdio: ["ignore", "pipe", "pipe"]
    });
    child.stdout.on("data", (chunk) => process.stdout.write(chunk));
    child.stderr.on("data", (chunk) => process.stderr.write(chunk));
    return child;
};

const main = async () => {
    await run(process.execPath, ["artifacts/db-reset.js"], {
        NODE_ENV: "test",
        MONGODB_URI: MONGO_URI
    });

    const app = startApp();
    const stop = () => {
        if (!app.killed) app.kill("SIGTERM");
    };
    process.on("SIGINT", () => { stop(); process.exit(130); });
    process.on("SIGTERM", () => { stop(); process.exit(143); });

    try {
        await waitForApp();
        const cypressBin = process.platform === "win32" ?
            "node_modules/.bin/cypress.cmd" :
            "node_modules/.bin/cypress";
        await run(cypressBin, ["run", "--config", "video=true"], {
            NODE_ENV: "test",
            MONGODB_URI: MONGO_URI
        });
    } finally {
        stop();
    }
};

main().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
