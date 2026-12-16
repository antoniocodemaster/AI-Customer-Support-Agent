import { Router } from "express";
import { getPolicyValues } from "../knowledge/storePolicy";

// Public: the store page shows these values. Changing them is an admin route (routes/admin.ts).
export const storePolicyRouter = Router();

storePolicyRouter.get("/", async (_req, res) => {
  res.json(await getPolicyValues());
});
