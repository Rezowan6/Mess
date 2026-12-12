import { Op } from "sequelize";
import { BaseRepository } from "@/common/repo/base.repository.js";
import { PaymentGatewayEvent } from "./paymentGatewayEvent.model.js";
import { GatewayEventStatus } from "./paymentGatewayEvent.interface.js";

class PaymentGatewayEventRepository extends BaseRepository<PaymentGatewayEvent> {
  constructor() {
    super(PaymentGatewayEvent);
  }

  async findByFingerprint(
    fingerprint: string,
  ): Promise<PaymentGatewayEvent | null> {
    return this.findOne({ eventFingerprint: fingerprint });
  }

  async findFailedOrProcessing(): Promise<PaymentGatewayEvent[]> {
    return this.findAll({
      where: {
        status: {
          [Op.in]: [
            GatewayEventStatus.RECEIVED,
            GatewayEventStatus.PROCESSING,
            GatewayEventStatus.FAILED,
          ],
        },
      },
      order: [["createdAt", "ASC"]],
      limit: 50,
    });
  }
}
export const paymentGatewayEventRepository =
  new PaymentGatewayEventRepository();
