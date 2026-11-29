import { createCmsHandler } from "./apiHandler.mjs";

export function cmsBackendPlugin(projectRoot) {
  const handle = createCmsHandler({ projectRoot });

  const attach = (middlewares) => {
    middlewares.use(async (req, res, next) => {
      try {
        const handled = await handle(req, res);
        if (!handled) next();
      } catch (err) {
        next(err);
      }
    });
  };

  return {
    name: "social-spark-cms-backend",
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}
