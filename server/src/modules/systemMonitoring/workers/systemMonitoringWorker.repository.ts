import { SystemMonitoringWorker } from "./systemMonitoringWorker.model.js";
import type {
  ProcessRole,
  WorkerStatus,
  WorkerType,
} from "../systemMonitoring.interface.js";

export class SystemMonitoringWorkerRepository {
  findOne(instanceId: string, workerName: string) {
    return SystemMonitoringWorker.findOne({
      where: { instanceId, workerName },
    });
  }

  create(values: {
    id: string;
    instanceId: string;
    workerName: string;
    workerType: WorkerType;
    processRole: ProcessRole;
    hostName: string;
    processId: number;
    status: WorkerStatus;
    lastHeartbeatAt: Date;
  }) {
    return SystemMonitoringWorker.create(values);
  }

  listByInstance(instanceId: string) {
    return SystemMonitoringWorker.findAll({
      where: { instanceId },
      order: [["workerName", "ASC"]],
    });
  }

  listAll() {
    return SystemMonitoringWorker.findAll({
      order: [
        ["status", "ASC"],
        ["workerName", "ASC"],
      ],
    });
  }
}

export const systemMonitoringWorkerRepository =
  new SystemMonitoringWorkerRepository();
