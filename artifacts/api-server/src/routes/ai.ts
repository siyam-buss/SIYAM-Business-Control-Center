import { Router, Request, Response } from "express";
import { aiManager } from "../data/aiManager";
import { store } from "../data/store";
import { optionalAuth } from "../middlewares/authMiddleware";

const router = Router();

// Helper to resolve actor context safely
function resolveActor(req: Request) {
  if (req.userContext) {
    return {
      id: req.userContext.id,
      email: req.userContext.email,
      displayName: req.userContext.displayName,
      roleId: req.userContext.roleId,
      roleName: req.userContext.roleName,
      organizationId: req.userContext.organizationId,
      businessId: req.userContext.businessId,
      branchId: req.userContext.branchId,
      warehouseId: (req.userContext as any).warehouseId,
      permissions: req.userContext.permissions || [],
    };
  }

  // Fallback default actor if unauthenticated (e.g. initial dev preview)
  const defaultOrg = store.organizations[0];
  const defaultBiz = store.businesses[0];
  const defaultBranch = store.branches[0];
  const defaultWh = store.warehouses[0];
  const defaultRole = store.roles[0];

  return {
    id: store.user.id,
    email: store.user.email,
    displayName: store.user.displayName,
    roleId: defaultRole ? defaultRole.id : "00000000-0000-4000-8000-000000000041",
    roleName: defaultRole ? defaultRole.name : "Enterprise Super Administrator",
    organizationId: defaultOrg ? defaultOrg.id : "00000000-0000-4000-8000-000000000001",
    businessId: defaultBiz ? defaultBiz.id : null,
    branchId: defaultBranch ? defaultBranch.id : null,
    warehouseId: defaultWh ? defaultWh.id : null,
    permissions: ["*"],
  };
}

// ============================================================================
// 1. POST /query — Natural Language Question Processing (Zero-PII, Scope-Bounded)
// ============================================================================
router.post(["/query", "/ai/query"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const { query, conversationId, organizationId, businessId, branchId, warehouseId, language } = req.body;

    if (!query || typeof query !== "string" || !query.trim()) {
      res.status(400).json({
        success: false,
        error: "Missing required parameter 'query'. A natural language question string is required.",
      });
      return;
    }

    const actor = resolveActor(req);

    const result = aiManager.executeQuery({
      query: query.trim(),
      conversationId,
      organizationId: organizationId || actor.organizationId,
      businessId: businessId || actor.businessId || undefined,
      branchId: branchId || actor.branchId || undefined,
      warehouseId: warehouseId || actor.warehouseId || undefined,
      language,
      actor,
    });

    res.status(200).json({
      success: true,
      data: result,
      queryId: result.queryId,
      question: result.question,
      answer: result.answer,
      detectedLanguage: result.detectedLanguage,
      intent: result.intent,
      skill: result.skill,
      structuredData: result.structuredData,
      cached: result.cached,
      dataProvenance: result.dataProvenance,
      disclaimer: result.disclaimer,
      latencyMs: result.latencyMs,
    });
  } catch (error: any) {
    const statusCode = error.statusCode || 400;
    res.status(statusCode).json({
      success: false,
      code: error.code || "AI_QUERY_ERROR",
      error: error.message,
    });
  }
});

// ============================================================================
// 2. GET & POST /conversations — Manage Scoped Conversations
// ============================================================================
router.get(["/conversations", "/ai/conversations"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const userId = (req.query.userId as string) || (actor.roleName.toLowerCase().includes("super administrator") ? undefined : actor.id);

    const conversations = aiManager.listConversations({
      organizationId: orgId,
      businessId: bizId,
      userId,
    });

    res.status(200).json({
      success: true,
      data: conversations,
      conversations,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post(["/conversations", "/ai/conversations"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const { title, organizationId, businessId, branchId, primaryLanguage } = req.body;

    if (!title || typeof title !== "string") {
      res.status(400).json({
        success: false,
        error: "Missing required field 'title' for conversation creation.",
      });
      return;
    }

    const conversation = aiManager.createConversation({
      title: title.trim(),
      organizationId: organizationId || actor.organizationId,
      businessId: businessId || actor.businessId,
      branchId: branchId || actor.branchId,
      userId: actor.id,
      primaryLanguage: primaryLanguage || "bn-BD",
    });

    res.status(201).json({
      success: true,
      data: conversation,
      conversation,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get(["/conversations/:id", "/ai/conversations/:id"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const convData = aiManager.getConversation(req.params.id);
    if (!convData) {
      res.status(404).json({
        success: false,
        error: `Conversation '${req.params.id}' not found.`,
      });
      return;
    }

    // Organization isolation is strict: Even a Super Admin belongs to their specific organization and cannot view another organization's conversations
    if (convData.conversation.organizationId !== actor.organizationId) {
      res.status(403).json({
        success: false,
        code: "SCOPE_DENIED",
        error: "Forbidden: You cannot access conversations belonging to another organization.",
      });
      return;
    }

    const isSuperAdmin = actor.roleName.toLowerCase().includes("super administrator");
    if (!isSuperAdmin) {
      if (actor.businessId && convData.conversation.businessId && convData.conversation.businessId !== actor.businessId) {
        res.status(403).json({
          success: false,
          code: "SCOPE_DENIED",
          error: "Forbidden: You cannot access conversations belonging to another business unit.",
        });
        return;
      }
    }

    res.status(200).json({
      success: true,
      data: convData.conversation,
      conversation: convData.conversation,
      messages: convData.messages,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 3. GET /skills — List Registered AI Skills
// ============================================================================
router.get(["/skills", "/ai/skills"], (_req: Request, res: Response): void => {
  try {
    const skills = aiManager.skillRegistry;
    res.status(200).json({
      success: true,
      data: skills,
      skills,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 4. GET /insights — Auto-Generated Proactive Business Insights
// ============================================================================
router.get(["/insights", "/ai/insights"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const branchId = (req.query.branchId as string) || actor.branchId;

    let insights = aiManager.listInsights({
      organizationId: orgId,
      businessId: bizId,
      branchId,
    });

    // Role-based insight filtering: Cashiers and operators only see operational/inventory alerts, not confidential executive financial insights
    const isExecutive = actor.roleName.toLowerCase().includes("administrator") ||
      actor.roleName.toLowerCase().includes("owner") ||
      actor.roleName.toLowerCase().includes("director") ||
      actor.roleName.toLowerCase().includes("controller") ||
      actor.roleName.toLowerCase().includes("general manager");

    if (!isExecutive && !actor.permissions.includes("*") && !actor.permissions.includes("accounting.view")) {
      insights = insights.filter((i) => i.category !== "FINANCIAL_HEALTH");
    }

    res.status(200).json({
      success: true,
      data: insights,
      insights,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 5. GET /anomalies — Detected Operational & Financial Anomalies
// ============================================================================
router.get(["/anomalies", "/ai/anomalies"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);

    // Verify audit_view / ai.audit.view permission
    const hasAuditPerm =
      actor.roleName.toLowerCase().includes("super administrator") ||
      actor.permissions.includes("*") ||
      actor.permissions.includes("ai.audit.view") ||
      actor.permissions.includes("audit:read_all") ||
      actor.permissions.includes("audit_view");

    if (!hasAuditPerm) {
      res.status(403).json({
        success: false,
        code: "PERMISSION_DENIED",
        error: "Forbidden: Permission 'ai.audit.view' or 'audit_view' is required to inspect anomaly detections.",
      });
      return;
    }

    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const branchId = (req.query.branchId as string) || actor.branchId;
    const status = req.query.status as string | undefined;

    const anomalies = aiManager.listAnomalies({
      organizationId: orgId,
      businessId: bizId,
      branchId,
      status,
    });

    res.status(200).json({
      success: true,
      data: anomalies,
      anomalies,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 6. GET /forecast/* — Statistical Demand, Stock, and Cash Projections
// ============================================================================
router.get(["/forecast/sales", "/ai/forecast/sales"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const branchId = (req.query.branchId as string) || actor.branchId;

    const forecast = aiManager.getForecast("SALES_DEMAND", {
      organizationId: orgId,
      businessId: bizId,
      branchId,
    });

    res.status(200).json({
      success: true,
      data: forecast,
      forecast,
      disclaimer: forecast?.disclaimerBanner,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get(["/forecast/stock", "/ai/forecast/stock"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const branchId = (req.query.branchId as string) || actor.branchId;

    const forecast = aiManager.getForecast("STOCK_DEPLETION", {
      organizationId: orgId,
      businessId: bizId,
      branchId,
    });

    res.status(200).json({
      success: true,
      data: forecast,
      forecast,
      disclaimer: forecast?.disclaimerBanner,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get(["/forecast/cashflow", "/ai/forecast/cashflow"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const orgId = (req.query.organizationId as string) || actor.organizationId;
    const bizId = (req.query.businessId as string) || actor.businessId;
    const branchId = (req.query.branchId as string) || actor.branchId;

    const forecast = aiManager.getForecast("CASH_FLOW", {
      organizationId: orgId,
      businessId: bizId,
      branchId,
    });

    res.status(200).json({
      success: true,
      data: forecast,
      forecast,
      disclaimer: forecast?.disclaimerBanner,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 7. GET /suggested-questions — Role & Business-Tailored Suggestions
// ============================================================================
router.get(["/suggested-questions", "/ai/suggested-questions"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const roleName = req.query.roleName as string | undefined;
    const businessType = req.query.businessType as string | undefined;

    const questions = aiManager.getSuggestedQuestions(roleName, businessType);

    res.status(200).json({
      success: true,
      data: questions,
      questions,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 8. GET /audit-log — Immutable AI Query History & Permission Enforcement Logs
// ============================================================================
router.get(["/audit-log", "/ai/audit-log"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const actor = resolveActor(req);
    const isSuperAdmin = actor.roleName.toLowerCase().includes("super administrator");

    let queries = aiManager.queries;
    let permissionLogs = aiManager.permissionLogs;

    // Filter queries and audit records by actor tenant scope
    if (!isSuperAdmin) {
      queries = queries.filter((q) => {
        if (q.organizationId !== actor.organizationId) return false;
        if (actor.businessId && q.businessId && q.businessId !== actor.businessId) return false;
        return true;
      });
      permissionLogs = permissionLogs.filter((p) => {
        if (p.organizationId !== actor.organizationId) return false;
        if (actor.businessId && p.businessId && p.businessId !== actor.businessId) return false;
        return true;
      });
    }

    res.status(200).json({
      success: true,
      data: queries,
      auditLogs: queries,
      permissionLogs,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 9. GET /provider-status — AI Provider Health & Quota Consumption Check
// ============================================================================
router.get(["/provider-status", "/ai/provider-status"], (_req: Request, res: Response): void => {
  try {
    const status = aiManager.getProviderStatus();

    res.status(200).json({
      success: true,
      data: status,
      status,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// 10. POST /cache/invalidate — Event-Driven Cache Invalidation
// ============================================================================
router.post(["/cache/invalidate", "/ai/cache/invalidate"], optionalAuth, (req: Request, res: Response): void => {
  try {
    const { organizationId, businessId, branchId } = req.body || {};
    const evictedCount = aiManager.invalidateCache({ organizationId, businessId, branchId });

    res.status(200).json({
      success: true,
      evictedCount,
      message: `Evicted ${evictedCount} cached AI responses.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
