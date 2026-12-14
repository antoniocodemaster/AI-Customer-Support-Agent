import { app } from "./app";
import { config } from "./config";

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port} (model: ${config.llm.model})`);
});
