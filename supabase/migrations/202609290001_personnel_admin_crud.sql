-- Authenticated administrators can mutate personnel only when the backend
-- calculates the manage_personnel permission for that same organization.
drop policy if exists "insert managed personnel" on public.personnel_employees;
create policy "insert managed personnel" on public.personnel_employees
for insert to authenticated
with check (public.has_organization_permission(organization_id, 'manage_personnel'));

drop policy if exists "update managed personnel" on public.personnel_employees;
create policy "update managed personnel" on public.personnel_employees
for update to authenticated
using (public.has_organization_permission(organization_id, 'manage_personnel'))
with check (public.has_organization_permission(organization_id, 'manage_personnel'));

drop policy if exists "delete managed personnel" on public.personnel_employees;
create policy "delete managed personnel" on public.personnel_employees
for delete to authenticated
using (public.has_organization_permission(organization_id, 'manage_personnel'));

grant insert (
  organization_id, source_row, employee_number, full_name, document_number,
  blood_type, clothing_size, job_title, base_salary, transport_allowance,
  total_compensation, contract_type, hire_date, birth_date, home_address,
  phone, work_email, health_provider, occupational_risk_provider,
  compensation_fund, pension_fund, severance_fund, termination_date,
  employment_status
) on public.personnel_employees to authenticated;

grant update (
  employee_number, full_name, clothing_size, job_title, contract_type,
  hire_date, work_email, employment_status, updated_at
) on public.personnel_employees to authenticated;

grant delete on public.personnel_employees to authenticated;
