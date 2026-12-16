using MediatR;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Application.Features.Contracts.Commands.CreateContract;
using RealEstate.Application.Interfaces;
using RealEstate.Application.Interfaces.Properties;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Common;
using RealEstate.Shared.Common.Exceptions;

public sealed class CreateContractCommandHandler
    : IRequestHandler<CreateContractCommand, ApiResponse<Guid>>
{
    private readonly IContractRepository _contracts;
    private readonly IPropertyRepository _properties;
    private readonly IPaymentRepository _payments;
    private readonly IClientRepository _clients;
    private readonly IUserRepository _users;
    private readonly IUnitOfWork _uow;
    private readonly IContractNumberGenerator _numberGenerator;
    private readonly IPaymentGeneratorService _paymentGenerator;

    public CreateContractCommandHandler(
        IContractRepository contracts, IPropertyRepository properties,
        IPaymentRepository payments, IClientRepository clients, IUserRepository users,
        IUnitOfWork uow, IContractNumberGenerator numberGenerator,
        IPaymentGeneratorService paymentGenerator)
    {
        _contracts = contracts; _properties = properties; _payments = payments;
        _clients = clients; _users = users; _uow = uow;
        _numberGenerator = numberGenerator; _paymentGenerator = paymentGenerator;
    }

    public async Task<ApiResponse<Guid>> Handle(
        CreateContractCommand cmd, CancellationToken ct)
    {
        // tracked entity, scoped to the company
        var property = await _properties.GetByIdForDeleteAsync(cmd.PropertyId, cmd.CompanyId, ct)
            ?? throw new NotFoundException("العقار", cmd.PropertyId);

        if (property.PropertyStatus != PropertyStatus.Available)
            throw new ConflictException("العقار غير متاح للتعاقد");

        var purposeMatches = cmd.ContractType == ContractType.Rent
            ? property.Purpose is PropertyPurpose.ForRent or PropertyPurpose.ForRentAndSale
            : property.Purpose is PropertyPurpose.ForSale or PropertyPurpose.ForRentAndSale;
        if (!purposeMatches)
            throw new ConflictException("نوع العقد لا يتوافق مع غرض العقار");

        if (!await _clients.ExistsInCompanyAsync(cmd.ClientId, cmd.CompanyId, ct))
            throw new NotFoundException("العميل", cmd.ClientId);

        if (!await _users.AnyAsync(
                u => u.Id == cmd.AgentId && u.CompanyId == cmd.CompanyId && u.IsActive, ct))
            throw new NotFoundException("الوكيل", cmd.AgentId);

        if (await _contracts.HasOpenContractForPropertyAsync(cmd.PropertyId, cmd.CompanyId, ct: ct))
            throw new ConflictException("يوجد عقد نشط مرتبط بهذا العقار بالفعل");

        var contract = new Contract
        {
            ContractNumber = await _numberGenerator.GenerateAsync(cmd.CompanyId, ct),
            ContractType = cmd.ContractType,
            ContractStatus = ContractStatus.Active,
            Amount = cmd.Amount,
            SecurityDeposit = cmd.SecurityDeposit,
            PaymentCycle = cmd.PaymentCycle,
            PaymentMethod = cmd.PaymentMethod,
            CommissionType = cmd.CommissionType,
            Commission = cmd.Commission,
            CommissionStatus = CommissionStatus.Pending,
            StartDate = cmd.StartDate,
            EndDate = cmd.EndDate,
            Notes = cmd.Notes,
            PropertyId = cmd.PropertyId,
            ClientId = cmd.ClientId,
            AgentId = cmd.AgentId,
            CompanyId = cmd.CompanyId
        };

        property.PropertyStatus = cmd.ContractType == ContractType.Rent
            ? PropertyStatus.Rented : PropertyStatus.Sold;

        _contracts.Add(contract);

        if (cmd.ContractType == ContractType.Rent
            && cmd.PaymentCycle.HasValue && cmd.EndDate.HasValue)
        {
            _payments.AddRange(_paymentGenerator.Generate(
                contract.Id, cmd.CompanyId, cmd.Amount,
                cmd.StartDate, cmd.EndDate.Value, cmd.PaymentCycle.Value));
        }

        await _uow.SaveChangesAsync(ct);   // one save: contract, payments and status together

        return ApiResponse<Guid>.Ok(contract.Id, "تم إنشاء العقد بنجاح");
    }
}