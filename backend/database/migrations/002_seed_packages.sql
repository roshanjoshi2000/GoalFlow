BEGIN;

-- ============================================
-- GoalFlow Standard Goal Packages
-- Version: 1.0.0
-- Inspired by ISKCON's Sadhana Chart
-- ============================================

-- 1. Standard package templates

INSERT INTO public.package_templates
(name, description, category, icon, color)
VALUES
(
    'Sadhana & Discipline',
    'Build spiritual discipline, consistency and daily accountability.',
    'Spirituality',
    'sun',
    '#EAB308'
),
(
    'Balanced Life',
    'Develop healthy and sustainable everyday routines.',
    'Lifestyle',
    'heart',
    '#EC4899'
),
(
    'Student Success',
    'Improve academic focus and learning consistency.',
    'Education',
    'graduation-cap',
    '#8B5CF6'
),
(
    'Fitness Journey',
    'Build an active and healthier lifestyle.',
    'Fitness',
    'dumbbell',
    '#22C55E'
),
(
    'Mental Wellbeing',
    'Develop mindfulness and emotional wellbeing.',
    'Wellbeing',
    'brain',
    '#3B82F6'
),
(
    'Productivity',
    'Improve focus, planning and time management.',
    'Productivity',
    'zap',
    '#F97316'
)
ON CONFLICT (name) DO NOTHING;


-- 2. Reusable goal templates

INSERT INTO public.goal_templates
(id, title, category, tracking_type,
 target, unit, frequency, weight, icon)
VALUES

-- Sadhana & Discipline

('00000000-0000-4000-8000-000000000001',
 'Wake up early', 'Spirituality',
 'completion', 1, NULL, 'daily', 1, 'sunrise'),

('00000000-0000-4000-8000-000000000002',
 'Chanting', 'Spirituality',
 'counter', 16, 'rounds', 'daily', 1, 'heart'),

('00000000-0000-4000-8000-000000000003',
 'Spiritual reading', 'Spirituality',
 'duration', 30, 'minutes', 'daily', 1, 'book-open'),

('00000000-0000-4000-8000-000000000004',
 'Daily reflection', 'Wellbeing',
 'completion', 1, NULL, 'daily', 1, 'notebook-pen'),

-- Balanced Life

('00000000-0000-4000-8000-000000000005',
 'Drink water', 'Health',
 'quantity', 2, 'litres', 'daily', 1, 'droplets'),

('00000000-0000-4000-8000-000000000006',
 'Exercise', 'Fitness',
 'duration', 30, 'minutes', 'daily', 1, 'activity'),

('00000000-0000-4000-8000-000000000007',
 'Reading', 'Personal Growth',
 'quantity', 20, 'pages', 'daily', 1, 'book-open'),

('00000000-0000-4000-8000-000000000008',
 'Sleep on time', 'Health',
 'completion', 1, NULL, 'daily', 1, 'moon'),

-- Student Success

('00000000-0000-4000-8000-000000000009',
 'Study', 'Education',
 'duration', 120, 'minutes', 'daily', 1, 'graduation-cap'),

('00000000-0000-4000-8000-000000000010',
 'Review notes', 'Education',
 'duration', 20, 'minutes', 'daily', 1, 'notebook'),

('00000000-0000-4000-8000-000000000011',
 'Complete assignments', 'Education',
 'completion', 1, NULL, 'weekly', 1, 'clipboard-check'),

-- Fitness Journey

('00000000-0000-4000-8000-000000000012',
 'Daily steps', 'Fitness',
 'quantity', 8000, 'steps', 'daily', 1, 'footprints'),

('00000000-0000-4000-8000-000000000013',
 'Workout', 'Fitness',
 'counter', 3, 'sessions', 'weekly', 1, 'dumbbell'),

('00000000-0000-4000-8000-000000000014',
 'Stretching', 'Fitness',
 'duration', 10, 'minutes', 'daily', 1, 'activity'),

-- Mental Wellbeing

('00000000-0000-4000-8000-000000000015',
 'Meditation', 'Wellbeing',
 'duration', 10, 'minutes', 'daily', 1, 'brain'),

('00000000-0000-4000-8000-000000000016',
 'Gratitude journal', 'Wellbeing',
 'completion', 1, NULL, 'daily', 1, 'heart'),

('00000000-0000-4000-8000-000000000017',
 'Mindful walk', 'Wellbeing',
 'duration', 20, 'minutes', 'daily', 1, 'footprints'),

-- Productivity

('00000000-0000-4000-8000-000000000018',
 'Deep work', 'Productivity',
 'duration', 60, 'minutes', 'daily', 1, 'timer'),

('00000000-0000-4000-8000-000000000019',
 'Plan the day', 'Productivity',
 'completion', 1, NULL, 'daily', 1, 'calendar-check'),

('00000000-0000-4000-8000-000000000020',
 'Distraction-free session', 'Productivity',
 'duration', 30, 'minutes', 'daily', 1, 'focus'),

('00000000-0000-4000-8000-000000000021',
 'Daily review', 'Productivity',
 'completion', 1, NULL, 'daily', 1, 'list-checks')

ON CONFLICT (id) DO NOTHING;


-- 3. Connect goals to standard packages

INSERT INTO public.package_template_goals
(package_template_id, goal_template_id, display_order)

SELECT
    p.id,
    g.id,
    mapping.display_order
FROM (
    VALUES
    ('Sadhana & Discipline', 1, 1),
    ('Sadhana & Discipline', 2, 2),
    ('Sadhana & Discipline', 3, 3),
    ('Sadhana & Discipline', 4, 4),

    ('Balanced Life', 5, 1),
    ('Balanced Life', 6, 2),
    ('Balanced Life', 7, 3),
    ('Balanced Life', 8, 4),

    ('Student Success', 9, 1),
    ('Student Success', 10, 2),
    ('Student Success', 7, 3),
    ('Student Success', 11, 4),

    ('Fitness Journey', 12, 1),
    ('Fitness Journey', 13, 2),
    ('Fitness Journey', 5, 3),
    ('Fitness Journey', 14, 4),

    ('Mental Wellbeing', 15, 1),
    ('Mental Wellbeing', 16, 2),
    ('Mental Wellbeing', 17, 3),
    ('Mental Wellbeing', 4, 4),

    ('Productivity', 18, 1),
    ('Productivity', 19, 2),
    ('Productivity', 20, 3),
    ('Productivity', 21, 4)

) AS mapping(package_name, goal_number, display_order)

JOIN public.package_templates p
    ON p.name = mapping.package_name

JOIN public.goal_templates g
    ON g.id = (
        '00000000-0000-4000-8000-' ||
        LPAD(mapping.goal_number::text, 12, '0')
    )::uuid

ON CONFLICT (package_template_id, goal_template_id)
DO NOTHING;

COMMIT;