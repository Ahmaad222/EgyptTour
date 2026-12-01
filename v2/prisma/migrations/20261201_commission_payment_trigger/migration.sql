-- Commission can be accrued when the traveller's payment succeeds.
ALTER TYPE "CommissionEarningTrigger" ADD VALUE IF NOT EXISTS 'ON_PAYMENT';
