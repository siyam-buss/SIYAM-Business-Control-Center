import { Router, type IRouter } from "express";
import {
  ListRolesResponse,
  ListRolesQueryParams,
  ListPermissionsResponse,
} from "@workspace/api-zod";
import { store } from "../data/store";

const router: IRouter = Router();

router.get("/roles", (req, res) => {
  const query = ListRolesQueryParams.parse(req.query);
  const items = store.roles.filter((r) => r.organizationId === query.organizationId);
  const data = ListRolesResponse.parse(items);
  res.json(data);
});

router.get("/permissions", (_req, res) => {
  const data = ListPermissionsResponse.parse(store.permissions);
  res.json(data);
});

export default router;
