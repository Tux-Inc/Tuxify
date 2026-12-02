// Same script as database/init.js (Docker Compose): kustomize only reads
// files under k8s/production. Creates the flows user in the application
// database (flows authenticates against it, authSource = database).
db.createUser({
    user: process.env.MONGO_INITDB_ROOT_USERNAME,
    pwd: process.env.MONGO_INITDB_ROOT_PASSWORD,
    roles: [{ role: 'readWrite', db: process.env.MONGO_INITDB_DATABASE }],
  });
