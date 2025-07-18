import AddInstitutionForm from "@/components/Institutions/AddInstitutionForm";
import { RequireSuperAdmin } from "@/components/RequireSuperAdmin";

export default function AddInstitutionPage() {
  return (
    <RequireSuperAdmin>
      <div>
        <h1 className="text-xl font-bold mb-4">Create an Institution</h1>
        <AddInstitutionForm />
      </div>
    </RequireSuperAdmin>
  );
}