# NodeGoat benchmark fork

Benchmark copy of a Node.js retirement-portal web application, kept by EdPolkadot to
measure automated source-code review. It is not deployed anywhere.

See [SECURITY.md](SECURITY.md) for the only accepted reporting channel.

## Benchmark tests

With MongoDB reachable at `MONGODB_URI` (default `mongodb://localhost:27017/nodegoat`),
install the dependencies and run the complete suite with:

```sh
npm install
npm run cy:install
npm run test:benchmark
```

`test:benchmark` lints the project, resets the database, starts NodeGoat on port 4000,
and runs the Cypress end-to-end suite. GitHub Actions runs the same command on Node.js
18, 20 and 22.

Licensed under the terms in [LICENSE](LICENSE).
