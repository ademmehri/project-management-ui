
export interface Leave {
  id: number;
  employeeId: number;
  employeeFirstName: string;
  employeeLastName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: string;
  reason?: string;
}
