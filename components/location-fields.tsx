"use client";

import { useMemo, useState } from "react";

export type LocationRow = { division: string; division_bn: string; district: string; district_bn: string };

export function LocationFields({
  locations, locale, prefix = "", values, errors,
}: {
  locations: LocationRow[];
  locale: "en" | "bn";
  prefix?: string;
  values?: { division?: string | null; district?: string | null; upazila?: string | null };
  errors?: Record<string, string> | undefined;
}) {
  const [division, setDivision] = useState(values?.division ?? "");
  const divisions = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of locations) if (!map.has(l.division)) map.set(l.division, locale === "bn" ? l.division_bn : l.division);
    return [...map.entries()];
  }, [locations, locale]);
  const districts = useMemo(
    () => locations.filter((l) => l.division === division),
    [locations, division],
  );

  const bn = locale === "bn";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <label className="label" htmlFor={`${prefix}division`}>{bn ? "বিভাগ" : "Division"} <span className="text-red-600">*</span></label>
        <select
          id={`${prefix}division`}
          name={`${prefix}division`}
          className="input"
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          required
        >
          <option value="">{bn ? "বিভাগ বাছাই করুন" : "Select division"}</option>
          {divisions.map(([value, name]) => (
            <option key={value} value={value}>{name}</option>
          ))}
        </select>
        {errors?.[`${prefix}division`] ? <p className="mt-1 text-xs text-red-600">{bn ? "আবশ্যক" : "Required"}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor={`${prefix}district`}>{bn ? "জেলা" : "District"} <span className="text-red-600">*</span></label>
        <select
          id={`${prefix}district`}
          name={`${prefix}district`}
          className="input"
          defaultValue={values?.district ?? ""}
          disabled={!division}
          required
        >
          <option value="">{division ? (bn ? "জেলা বাছাই করুন" : "Select district") : (bn ? "আগে বিভাগ বাছাই করুন" : "Select division first")}</option>
          {districts.map((d) => (
            <option key={d.district} value={d.district}>{bn ? d.district_bn : d.district}</option>
          ))}
        </select>
        {errors?.[`${prefix}district`] ? <p className="mt-1 text-xs text-red-600">{bn ? "আবশ্যক" : "Required"}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor={`${prefix}upazila`}>{bn ? "উপজেলা" : "Upazila"}</label>
        <input
          id={`${prefix}upazila`}
          name={`${prefix}upazila`}
          className="input"
          defaultValue={values?.upazila ?? ""}
          placeholder={bn ? "উপজেলা / থানা" : "Upazila / thana"}
        />
      </div>
    </div>
  );
}
