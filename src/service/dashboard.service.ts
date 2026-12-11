import {
  DashboardDao,
  dashboardDao,
  type DashboardPeriod,
} from "../daos/dashboard.dao.js";

export class DashboardService {
  constructor(private readonly dao: DashboardDao = dashboardDao) {}

  public getDashboard(period: DashboardPeriod) {
    return this.dao.getDashboard(period);
  }
}

export const dashboardService = new DashboardService();
