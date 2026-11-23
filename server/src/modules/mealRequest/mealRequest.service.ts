import sequelize from "@/configs/db.js";
import { ApiError } from "@/utils/ApiError.js";
import {
  ICreateMealRequestByDateDto,
  ICreateMealRequestDbDto,
  ICreateMealRequestDto,
  IRejectReq,
  MealRequestStatus,
} from "./mealRequest.interface.js";
import { mealRequestRepository } from "./mealRequest.repository.js";

import { appTime } from "@/configs/time.js";
import { formatDate, getAppDate, isSameDate } from "@/utils/date.util.js";
import { UniqueConstraintError } from "sequelize";
import { mealEntryGenerator } from "../mealEntry/mealEntry.generator.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { MealRequest } from "./mealRequest.model.js";
import { mealRequestApprovalJobService } from "../mealRequestApprovedJob/mealRequestApprovalJob.service.js";
import { MealRequestApprovalScope } from "../mealRequestApprovedJob/mealRequestApprovalJob.interface.js";
import { mealRequestNotificationOutboxRepository } from "../mealRequestNotification/mealRequestNotificationOutbox.repository.js";
import { buildMealRequestNotificationEvent } from "../mealRequestNotification/mealRequestNotification.logic.js";
import { MealRequestNotificationEventType } from "../mealRequestNotification/mealRequestNotification.constants.js";

export class MealRequestService {
  async create({
    payload,
    tenantId,
    userId,
    mealSessionId,
  }: {
    payload: ICreateMealRequestDto;
    tenantId: number;
    userId: number;
    mealSessionId: number;
  }) {
    const { fromDate, toDate, breakfast, lunch, dinner } = payload;

    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    if (!breakfast && !lunch && !dinner) {
      throw new ApiError(400, "Please select at least one meal");
    }

    if (fromDate > toDate) {
      throw new ApiError(400, "From date cannot be greater than to date.");
    }

    return await sequelize.transaction(async (transaction) => {
      const createdRequests: ICreateMealRequestDbDto[] = [];

      const skippedRequests: {
        date: Date;
        reason: string;
      }[] = [];

      const startDate = appTime(fromDate).startOf("day");
      const endDate = appTime(toDate).startOf("day");

      let currentDate = startDate;

      const existingRequests =
        await mealRequestRepository.getExistingRequestsInRange(
          {
            tenantId,
            mealSessionId,
            userId,
            fromDate,
            toDate,
          },
          transaction,
        );

      const existingRequestMap = new Map(
        existingRequests.map((request) => {
          return [formatDate(request.date), request];
        }),
      );

      while (currentDate <= endDate) {
        const requestDate = currentDate.toDate();

        const existingRequest = existingRequestMap.get(formatDate(requestDate));

        if (existingRequest) {
          skippedRequests.push({
            date: requestDate,
            reason:
              existingRequest.status === MealRequestStatus.PENDING
                ? "You already have a pending meal request for this date."
                : `A meal request already exists for this date with status "${existingRequest.status}".`,
          });

          currentDate = currentDate.add(1, "day");
          continue;
        }
        const requestData: ICreateMealRequestDbDto = {
          tenantId,
          mealSessionId,
          userId,

          date: requestDate,
          calendarDate: formatDate(requestDate),

          breakfast: breakfast ?? 0,
          lunch: lunch ?? 0,
          dinner: dinner ?? 0,

          status: MealRequestStatus.PENDING,
        };

        createdRequests.push(requestData);

        existingRequestMap.set(
          formatDate(requestDate),
          requestData as MealRequest,
        );

        currentDate = currentDate.add(1, "day");
      }

      if (createdRequests.length) {
        try {
          const insertedRequests = await mealRequestRepository.bulkCreate(
            createdRequests,
            { transaction },
          );
          await mealRequestNotificationOutboxRepository.enqueue(
            insertedRequests.map((request) =>
              buildMealRequestNotificationEvent({
                eventType: MealRequestNotificationEventType.REQUEST_CREATED,
                mealRequestId: request.id,
                tenantId: request.tenantId,
                mealSessionId: request.mealSessionId,
                userId: request.userId,
                targetDate: appTime(request.date).format("YYYY-MM-DD"),
                actorId: userId,
                actorType: "user",
              }),
            ),
            transaction,
          );
        } catch (error) {
          if (error instanceof UniqueConstraintError) {
            throw new ApiError(
              409,
              "A meal request already exists for one or more selected dates.",
            );
          }

          throw error;
        }
      }

      return {
        createdCount: createdRequests.length,
        skippedCount: skippedRequests.length,
        totalRequestedDays: endDate.diff(startDate, "day") + 1,
        skippedRequests,
      };
    });
  }

  async createByDate(payload: ICreateMealRequestByDateDto) {
    const { tenantId, userId, mealSessionId, breakfast, lunch, dinner } =
      payload;
    const date = appTime(payload.date).startOf("day").toDate();

    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    const today = getAppDate();

    if (date <= today) {
      throw new ApiError(404, `Meal request not allowed before today.`);
    }

    if (!breakfast && !lunch && !dinner) {
      throw new ApiError(400, "Please select at least one meal");
    }
    try {
      return await sequelize.transaction(async (transaction) => {
        const existsRequest = await mealRequestRepository.findOneByDate({
          tenantId,
          userId,
          mealSessionId,
          date,
          transaction,
        });

        if (existsRequest) {
          throw new ApiError(403, `Meal request already exisit for ${date}`);
        }

        const request = await mealRequestRepository.createWithOptions(
          {
            ...payload,
            date,
            calendarDate: formatDate(date),
          },
          { transaction },
        );

        await mealRequestNotificationOutboxRepository.enqueue(
          [
            buildMealRequestNotificationEvent({
              eventType: MealRequestNotificationEventType.REQUEST_CREATED,
              mealRequestId: request.id,
              tenantId,
              mealSessionId,
              userId,
              targetDate: appTime(request.date).format("YYYY-MM-DD"),
              actorId: userId,
              actorType: "user",
            }),
          ],
          transaction,
        );

        return request;
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "A meal request already exists for this calendar date.",
        );
      }

      throw error;
    }
  }

  async myPendingRequest({
    tenantId,
    userId,
    mealSessionId,
  }: {
    tenantId: number;
    userId: number;
    mealSessionId: number;
  }) {
    const request = await mealRequestRepository.getMyPendingReq(
      tenantId,
      mealSessionId,
      userId,
    );

    if (!request) {
      throw new ApiError(404, "Meal Request not found.");
    }

    return request;
  }

  async reject({
    id,
    tenantId,
    mealSessionId,
    managerId,
  }: {
    id: number;
    tenantId: number;
    mealSessionId: number;
    managerId: number;
  }) {
    return sequelize.transaction(async (transaction) => {
      await mealSessionRepository.ensureSessionOpen(
        tenantId,
        mealSessionId,
        transaction,
        { lock: true, lockMode: "share" },
      );

      const request = await mealRequestRepository.findRequestForUpdate(
        {
          id,
          tenantId,
          mealSessionId,
        },
        transaction,
      );

      if (!request) {
        throw new ApiError(404, "Meal request not found.");
      }

      if (request.status !== MealRequestStatus.PENDING) {
        throw new ApiError(400, "Only pending request can be rejected.");
      }

      const appDate = formatDate(getAppDate());
      const requestDate = formatDate(getAppDate(request.date));

      const isRejectDisabled = requestDate === appDate;

      if (isRejectDisabled) {
        throw new ApiError(400, "Today's meal requests cannot be rejected");
      }
      const [updatedCount] = await mealRequestRepository.rejectPendingRequest(
        {
          id,
          tenantId,
          mealSessionId,
          managerId,
          rejectedAt: new Date(),
        },
        transaction,
      );

      if (updatedCount !== 1) {
        throw new ApiError(409, "Meal request changed before it was rejected.");
      }

      request.status = MealRequestStatus.REJECTED;
      request.rejectedBy = managerId;

      return {
        ...request,
        status: MealRequestStatus.REJECTED,
      };
    });
  }

  async parmanetDelete({
    id,
    tenantId,
    mealSessionId,
    userId,
  }: {
    id: number;
    tenantId: number;
    mealSessionId: number;
    userId: number;
  }) {
    const date = getAppDate();

    await mealSessionRepository.ensureSessionOpen(tenantId, mealSessionId);

    const existsToDayPendingReq =
      await mealRequestRepository.findOneByDateAndId({
        id,
        tenantId,
        userId,
        mealSessionId,
        date,
      });

    const isTodayPending = isSameDate(existsToDayPendingReq?.date, date);

    if (
      existsToDayPendingReq?.status === MealRequestStatus.PENDING &&
      isTodayPending
    ) {
      throw new ApiError(
        400,
        "You cannot delete today's pending meal request.",
      );
    }

    const deletedCount = await mealRequestRepository.delete(
      {
        id,
        tenantId,
        mealSessionId,
        userId,
        status: MealRequestStatus.PENDING,
      },
      { force: true },
    );

    if (!deletedCount) {
      throw new ApiError(404, "Meal request not found");
    }

    return {
      deleted: true,
      id,
    };
  }

  // baki ace
  async getRejectMeals({ tenantId, mealSessionId }: IRejectReq) {
    const rejectReq = await mealRequestRepository.getRejectMealReq({
      tenantId,
      mealSessionId,
    });

    console.log(rejectReq.length);

    if (rejectReq.length <= 0) {
      throw new ApiError(404, "Reject meal request not found.");
    }
    return rejectReq;
  }

  async approve({
    id,
    tenantId,
    managerId,
    mealSessionId,
  }: {
    id: number;
    tenantId: number;
    managerId: number;
    mealSessionId: number;
  }) {
    return await sequelize.transaction(async (transaction) => {
      await mealSessionRepository.ensureSessionOpen(
        tenantId,
        mealSessionId,
        transaction,
        { lock: true, lockMode: "share" },
      );

      const request = await mealRequestRepository.findRequestForUpdate(
        {
          id,
          tenantId,
          mealSessionId,
        },
        transaction,
      );

      if (!request) {
        throw new ApiError(404, "Meal request not found.");
      }

      if (request.status !== MealRequestStatus.PENDING) {
        throw new ApiError(400, "Only pending request can be approved");
      }

      const appDate = formatDate(getAppDate());
      const requestDate = formatDate(getAppDate(request.date));

      // Previous + Today enabled
      // Tomorrow + future dates disabled
      const isApproveDisabled = requestDate > appDate;

      if (isApproveDisabled) {
        throw new ApiError(
          400,
          "Meal requests for tomorrow and future dates cannot be approved",
        );
      }

      const approvedAt = new Date();
      const [updatedCount] =
        await mealRequestRepository.approvePendingRequestsByIds(
          {
            tenantId,
            mealSessionId,
            requestIds: [id],
            managerId,
            approvedAt,
          },
          transaction,
        );

      if (updatedCount !== 1) {
        throw new ApiError(409, "Meal request changed before it was approved.");
      }

      await mealEntryGenerator.createFromMealRequest(request, transaction);
      await mealRequestNotificationOutboxRepository.enqueue(
        [
          buildMealRequestNotificationEvent({
            eventType: MealRequestNotificationEventType.REQUEST_APPROVED,
            mealRequestId: request.id,
            tenantId,
            mealSessionId,
            userId: request.userId,
            targetDate: appTime(request.date).format("YYYY-MM-DD"),
            actorId: managerId,
            actorType: "user",
          }),
        ],
        transaction,
      );

      request.status = MealRequestStatus.APPROVED;
      request.approvedBy = managerId;
      request.approvedAt = approvedAt;

      return request;
    });
  }

  async approveRange({
    tenantId,
    managerId,
    mealSessionId,
    fromDate,
    toDate,
    idempotencyKey,
  }: {
    tenantId: number;
    managerId: number;
    mealSessionId: number;
    fromDate: Date;
    toDate: Date;
    idempotencyKey?: string;
  }) {
    return mealRequestApprovalJobService.enqueue({
      tenantId,
      mealSessionId,
      initiatedBy: managerId,
      scope: MealRequestApprovalScope.RANGE,
      fromDate,
      toDate,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });
  }

  async approveAllPending({
    tenantId,
    managerId,
    mealSessionId,
    idempotencyKey,
  }: {
    tenantId: number;
    managerId: number;
    mealSessionId: number;
    idempotencyKey?: string;
  }) {
    return mealRequestApprovalJobService.enqueue({
      tenantId,
      mealSessionId,
      initiatedBy: managerId,
      scope: MealRequestApprovalScope.TODAY,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });
  }

  async approveAllEligible({
    tenantId,
    managerId,
    mealSessionId,
    idempotencyKey,
  }: {
    tenantId: number;
    managerId: number;
    mealSessionId: number;
    idempotencyKey?: string;
  }) {
    return mealRequestApprovalJobService.enqueue({
      tenantId,
      mealSessionId,
      initiatedBy: managerId,
      scope: MealRequestApprovalScope.ELIGIBLE,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });
  }

  async getApproves({
    tenantId,
    mealSessionId,
  }: {
    tenantId: number;
    mealSessionId: number;
  }) {
    const mealRequest = await mealRequestRepository.findAll({
      where: {
        tenantId,
        mealSessionId,
        status: MealRequestStatus.APPROVED,
      },
    });

    if (!mealRequest.length) {
      throw new ApiError(404, "today pending request not found.");
    }

    return mealRequest;
  }

  async getPendingRequests({
    tenantId,
    mealSessionId,
  }: {
    tenantId: number;
    mealSessionId: number;
  }) {
    const mealRequest =
      await mealRequestRepository.getPendingRequestsByTenantId(
        tenantId,
        mealSessionId,
      );

    return mealRequest;
  }
}

export const mealRequestService = new MealRequestService();
