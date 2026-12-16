using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;

namespace RealEstate.Infrastructure.Services
{
    public class PaymentGeneratorService : IPaymentGeneratorService
    {
        public IReadOnlyList<Payment> Generate(
     Guid contractId, Guid companyId, decimal totalAmount,
     DateTime startDate, DateTime endDate, PaymentCycle paymentCycle)
        {
            var months = paymentCycle switch
            {
                PaymentCycle.Monthly => 1,
                PaymentCycle.Quarterly => 3,
                PaymentCycle.SemiAnnual => 6,
                PaymentCycle.Annual => 12,
                _ => 1
            };

            // always counted from the start date: repeated AddMonths drifts (Jan 31, Feb 28, Mar 28)
            var dueDates = new List<DateTime>();
            for (var i = 0; ; i++)
            {
                var due = startDate.AddMonths(months * i);
                if (due >= endDate) break;          // end date is exclusive
                dueDates.Add(due);
            }
            if (dueDates.Count == 0) dueDates.Add(startDate);   // shorter than one cycle

            var count = dueDates.Count;
            var installment = Math.Round(totalAmount / count, 2, MidpointRounding.AwayFromZero);
            var payments = new List<Payment>(count);

            for (var i = 0; i < count; i++)
            {
                payments.Add(new Payment
                {
                    ContractId = contractId,
                    CompanyId = companyId,
                    PaymentNumber = i + 1,
                    // the last installment absorbs the rounding remainder, so the sum is exact
                    Amount = i == count - 1 ? totalAmount - installment * (count - 1) : installment,
                    DueDate = dueDates[i],
                    PaymentStatus = PaymentStatus.Pending
                });
            }

            return payments;
        }
    }
    }