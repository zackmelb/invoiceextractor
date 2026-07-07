import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/session";
import { UploadDropzone } from "@/components/UploadDropzone";
import { ManualBillForm } from "@/components/ManualBillForm";

export default async function UploadPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Add a Bill</h1>
        <p className="mt-2 text-lg app-card-secondary">
          Take a photo of a paper bill, or upload a PDF or image — we&apos;ll read it and fill in
          the details for you. One file can even list several bills or subscriptions at once
          (like a subscription summary) — we&apos;ll add each one separately.
        </p>
      </div>
      <UploadDropzone />

      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-slate-300" />
        <p className="text-lg font-semibold app-card-secondary">or type it in yourself</p>
        <div className="h-px flex-1 bg-slate-300" />
      </div>

      <div>
        <p className="mb-4 text-lg app-card-secondary">
          Prefer not to upload a file? Fill in the details by hand instead — this also works for
          yearly (annual) subscriptions.
        </p>
        <ManualBillForm />
      </div>
    </div>
  );
}
