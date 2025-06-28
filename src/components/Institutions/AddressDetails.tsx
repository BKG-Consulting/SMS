import React, { ChangeEvent, memo } from "react";

import { Institution, User, InstitutionType } from "@/types/institution";
import { TextAreaGroup } from "../FormElements/InputGroup/text-area";
import InputGroup from "../FormElements/InputGroup";

interface FormData extends Omit<Institution, "id" | "status" | "departments" | "roles"> {
  type: InstitutionType;
  timezone: string;
  currency: string;
  accreditationNumber: string;
  establishedYear: number;
  county: string;
  adminUser: Omit<User, "id" | "roleIds" | "departmentId">;
}

type FormErrors = Partial<FormData & { adminUser: Partial<Omit<User, "id" | "roleIds" | "departmentId">> & { form?: string } }>;

interface AddressDetailsProps {
  data: FormData;
  errors: FormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  loading: boolean;
}

const AddressDetails = memo(({ data, errors, handleChange, loading }: AddressDetailsProps) => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold">Address Details</h2>
    <TextAreaGroup
      label="Address"
      name="address"
      value={data.address ?? ""}
      onChange={handleChange}
      placeholder="Enter address (optional)"
      error={errors.address}
      disabled={loading}
    />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <InputGroup
        label="City"
        name="city"
        value={data.city ?? ""}
        onChange={handleChange}
        placeholder="e.g., Nairobi"
        error={errors.city}
        disabled={loading}
      />
      <InputGroup
        label="County"
        name="county"
        value={data.county ?? ""}
        onChange={handleChange}
        placeholder="e.g., Nairobi"
        error={errors.county}
        disabled={loading}
      />
      <InputGroup
        label="Country"
        name="country"
        value={data.country ?? ""}
        onChange={handleChange}
        placeholder="e.g., Kenya"
        error={errors.country}
        disabled={loading}
      />
    </div>
  </div>
));

export default AddressDetails;