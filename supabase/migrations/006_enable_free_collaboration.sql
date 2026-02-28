-- Enable collaboration feature for free plan
update public.plan_features
set value = 'true'
where feature_key = 'collaboration'
and plan_id = (select id from public.plans where name = 'free');
