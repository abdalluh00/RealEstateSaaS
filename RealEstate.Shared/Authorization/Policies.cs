namespace RealEstate.Shared.Authorization
{
    public static class Policies
    {
        
        public const string AdminAndUp = "AdminAndUp";
        public const string AgentAndUp = "AgentAndUp";
        public const string SameCompany = "SameCompany";
        public const string StaffOnly = "StaffOnly";
        public const string OwnerOnly = "OwnerOnly";
    }
}
