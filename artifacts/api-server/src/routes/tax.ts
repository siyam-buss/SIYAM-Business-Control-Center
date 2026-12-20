import { Router, type IRouter, Request, Response, NextFunction } from "express";
import { countryManager } from "../data/countryManager";
import { TransactionTaxType } from "../data/countryTypes";

const router: IRouter = Router();

/**
 * GET /tax/framework/:code or /api/v1/tax/framework/:code
 * Get tax rules for a jurisdiction (standard rate, withholding, e-invoice mandate)
 */
router.get(
  ["/tax/framework/:code", "/api/v1/tax/framework/:code"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const framework = countryManager.getTaxFramework(code);

      if (!framework) {
        res.status(404).json({
          error: `Tax framework for jurisdiction '${code}' not found.`,
          code: "TAX_FRAMEWORK_NOT_FOUND",
        });
        return;
      }

      res.json({
        success: true,
        data: framework,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /tax/calculate or /api/v1/tax/calculate
 * Calculate tax for a given amount, jurisdiction, and transaction type
 */
router.post(
  ["/tax/calculate", "/api/v1/tax/calculate"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        countryCode,
        amount,
        transactionType,
        customTaxRate,
        isExport,
        isTaxExempt,
        applyWithholding,
        withholdingRate,
        partyTaxIdentifier,
      } = req.body;

      if (amount === undefined || isNaN(Number(amount))) {
        res.status(400).json({
          error: "Field 'amount' must be a valid number.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const calc = countryManager.calculateTax({
        countryCode: countryCode || "BD",
        amount: Number(amount),
        transactionType: transactionType as TransactionTaxType,
        customTaxRate: customTaxRate !== undefined ? Number(customTaxRate) : undefined,
        isExport: Boolean(isExport),
        isTaxExempt: Boolean(isTaxExempt),
        applyWithholding: Boolean(applyWithholding),
        withholdingRate: withholdingRate !== undefined ? Number(withholdingRate) : undefined,
        partyTaxIdentifier,
      });

      res.json({
        success: true,
        data: calc,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /tax/operating-rates or /api/v1/tax/operating-rates
 * Summarized list of statutory tax rates across all operating jurisdictions
 */
router.get(
  ["/tax/operating-rates", "/api/v1/tax/operating-rates"],
  (_req: Request, res: Response, next: NextFunction) => {
    try {
      const countries = countryManager.listCountries(true);
      const rates = countries.map((c) => {
        const fw = countryManager.getTaxFramework(c.code);
        return {
          countryCode: c.code,
          countryName: c.name,
          currencyCode: c.defaultCurrencyCode,
          taxSystemType: fw?.taxSystemType || "NONE",
          taxAuthority: fw?.taxAuthorityName || "N/A",
          standardTaxRate: fw?.standardTaxRate ?? 0,
          withholdingApplicable: fw?.withholdingTaxApplicable ?? false,
          withholdingStandardRate: fw?.withholdingStandardRate ?? 0,
          electronicInvoicingMandate: fw?.electronicInvoicingMandate ?? false,
          invoiceNamingConvention: fw?.invoiceNamingConvention || "Invoice",
        };
      });

      res.json({
        success: true,
        count: rates.length,
        data: rates,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /tax/validate-id or /api/v1/tax/validate-id
 * Validates tax identification number against country-specific regulatory format
 */
router.post(
  ["/tax/validate-id", "/api/v1/tax/validate-id"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const { countryCode, taxIdentifier } = req.body;

      if (!countryCode || !taxIdentifier) {
        res.status(400).json({
          error: "Fields 'countryCode' and 'taxIdentifier' are required.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const fw = countryManager.getTaxFramework(countryCode);
      if (!fw) {
        res.status(404).json({
          error: `Tax framework for country '${countryCode}' not found.`,
          code: "TAX_FRAMEWORK_NOT_FOUND",
        });
        return;
      }

      let isValid = true;
      if (fw.taxIdentificationRegex) {
        const regex = new RegExp(fw.taxIdentificationRegex);
        isValid = regex.test(String(taxIdentifier).trim());
      }

      res.json({
        success: true,
        countryCode: countryCode.toUpperCase(),
        label: fw.taxIdentificationLabel,
        pattern: fw.taxIdentificationRegex,
        taxIdentifier: String(taxIdentifier).trim(),
        isValid,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
