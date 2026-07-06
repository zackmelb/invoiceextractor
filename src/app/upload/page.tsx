import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/session";
import { UploadDropzone } from "@/components/UploadDropzone";

export default async function UploadPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Add a Bill</h1>
        <p className="mt-2 text-lg app-card-secondary">
          Take a photo of a paper bill, or upload a PDF or image — we&apos;ll read it and fill in
          the details for you.
        </p>
      </div>
      <UploadDropzone />
    </div>
  );
}
