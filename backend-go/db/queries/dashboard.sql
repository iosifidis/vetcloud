-- name: GetDashboardStats :one
SELECT
    (SELECT COUNT(*) FROM clients)::INTEGER AS total_clients,
    (SELECT COUNT(*) FROM patients WHERE is_deceased = false)::INTEGER AS total_patients,
    (SELECT COUNT(*) FROM appointments WHERE DATE(start_time) = CURRENT_DATE)::INTEGER AS today_appointments,
    (SELECT COUNT(*) FROM appointments
     WHERE start_time >= DATE_TRUNC('week', CURRENT_DATE)
       AND start_time < DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '7 days'
    )::INTEGER AS week_appointments,
    (SELECT COUNT(*) FROM patients WHERE is_deceased = false AND species = 'DOG')::INTEGER AS dogs_count,
    (SELECT COUNT(*) FROM patients WHERE is_deceased = false AND species = 'CAT')::INTEGER AS cats_count,
    (SELECT COUNT(*) FROM clients WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE))::INTEGER AS new_clients_month,
    (SELECT COUNT(*) FROM clients WHERE is_stray_caretaker = true)::INTEGER AS stray_caretakers_count,
    (SELECT COUNT(*) FROM appointments WHERE DATE(start_time) = CURRENT_DATE AND status = 'COMPLETED')::INTEGER AS today_completed,
    (SELECT COUNT(*) FROM appointments WHERE DATE(start_time) = CURRENT_DATE AND status IN ('SCHEDULED', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'))::INTEGER AS today_scheduled;
