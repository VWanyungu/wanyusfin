import { redirect } from "next/navigation";
import { ScheduleForm } from "@/components/schedule-form";
import { getSchedule } from "@/lib/schedules";
import { formData } from "../form-data";

/** 04s Edit scheduled payment: ?id= */
export default async function EditSchedule({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { uid, props } = await formData();
  const schedule = await getSchedule(uid, Number((await searchParams).id));
  if (!schedule) redirect("/pay/scheduled");
  return <ScheduleForm {...props} schedule={schedule} />;
}
