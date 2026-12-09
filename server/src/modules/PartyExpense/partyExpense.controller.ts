import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { IPaginationQuery } from "@/types/pagination.interface.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { partyExpenseService } from "./partyExpense.service.js";
import { getIdParam } from "@/helpers/getIdParam.helper.js";

class PartyExpenseController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId, userId } = getTenantContext(req);

    const partyExpense = await partyExpenseService.create(
      {
        ...req.body,
        tenantId,
        mealSessionId,
        createdBy: userId,
      },
      req.body.memberIds,
    );

    return sendResponse(res, {
      statusCode: 201,
      message: "Party expense created successfully.",
      data: partyExpense,
    });
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const query = req.query as IPaginationQuery;

    const partyExpenses = await partyExpenseService.getAll({
      tenantId,
      mealSessionId,
      query,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Party expenses fetched successfully.",
      data: partyExpenses.data,
      meta: partyExpenses.meta,
    });
  });

  getMembers = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const members = await partyExpenseService.getMembers({
      id: getIdParam(req),
      tenantId,
      mealSessionId,
      search,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Party expense members fetched successfully.",
      data: members,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId, userId } = getTenantContext(req);

    const partyExpense = await partyExpenseService.update(
      {
        tenantId,
        mealSessionId,
        createdBy: userId,
        id: getIdParam(req),
      },
      req.body,
      req.body.memberIds,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Party expense updated successfully.",
      data: partyExpense,
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId, userId } = getTenantContext(req);

    await partyExpenseService.delete({
      tenantId,
      mealSessionId,
      createdBy: userId,
      id: getIdParam(req),
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Party expense deleted successfully.",
    });
  });
}

export const partyExpenseController = new PartyExpenseController();
