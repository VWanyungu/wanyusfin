import { ScheduleForm } from "@/components/schedule-form";
import { formData } from "../form-data";

/** 04r Create scheduled payment */
export default async function NewSchedule() {
  const { props } = await formData();
  return <ScheduleForm {...props} />;
}
