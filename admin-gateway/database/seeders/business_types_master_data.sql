-- Business Types Master Data
-- Import một lần cho toàn hệ thống (không có tenant_id)

INSERT INTO business_types (id, business_name, description, created_at, updated_at) VALUES
-- Beauty
('01234567-89ab-cdef-0123-456789abcdef', 'Beauty', 'Beauty and cosmetic services', NOW(), NOW()),

-- Beauty & Hair  
('11234567-89ab-cdef-0123-456789abcdef', 'Beauty & Hair', 'Combined beauty and hair services', NOW(), NOW()),

-- Hair
('21234567-89ab-cdef-0123-456789abcdef', 'Hair', 'Hair styling and treatment services', NOW(), NOW()),

-- Barber
('31234567-89ab-cdef-0123-456789abcdef', 'Barber', 'Men\'s grooming and barber services', NOW(), NOW()),

-- Body Art
('41234567-89ab-cdef-0123-456789abcdef', 'Body Art', 'Tattoo and piercing services', NOW(), NOW()),

-- Spa & Massage
('51234567-89ab-cdef-0123-456789abcdef', 'Spa & Massage', 'Spa treatments and massage services', NOW(), NOW()),

-- Health Clinic
('61234567-89ab-cdef-0123-456789abcdef', 'Health Clinic', 'Medical and health consultation services', NOW(), NOW()),

-- Personal Trainer
('71234567-89ab-cdef-0123-456789abcdef', 'Personal Trainer', 'Fitness and personal training services', NOW(), NOW()),

-- Tutoring/Consulting
('81234567-89ab-cdef-0123-456789abcdef', 'Tutoring/Consulting', 'Educational and business consulting services', NOW(), NOW()),

-- Everything else
('91234567-89ab-cdef-0123-456789abcdef', 'Everything else', 'Custom and miscellaneous services', NOW(), NOW());

-- Tạo mapping JSON để code có thể reference
-- JSON mapping for business type IDs:
/*
{
  "1": "01234567-89ab-cdef-0123-456789abcdef", // Beauty
  "2": "11234567-89ab-cdef-0123-456789abcdef", // Beauty & Hair
  "3": "21234567-89ab-cdef-0123-456789abcdef", // Hair
  "4": "31234567-89ab-cdef-0123-456789abcdef", // Barber
  "5": "41234567-89ab-cdef-0123-456789abcdef", // Body Art
  "6": "51234567-89ab-cdef-0123-456789abcdef", // Spa & Massage
  "7": "61234567-89ab-cdef-0123-456789abcdef", // Health Clinic
  "8": "71234567-89ab-cdef-0123-456789abcdef", // Personal Trainer
  "9": "81234567-89ab-cdef-0123-456789abcdef", // Tutoring/Consulting
  "10": "91234567-89ab-cdef-0123-456789abcdef" // Everything else
}
*/
