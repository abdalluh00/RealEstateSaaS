using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RealEstate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class DiagnoseModelChanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Cheques_ContractId_ChequeOrder",
                table: "Cheques");

            migrationBuilder.CreateIndex(
                name: "IX_Cheques_ContractId_ChequeOrder",
                table: "Cheques",
                columns: new[] { "ContractId", "ChequeOrder" },
                unique: true,
                filter: "[Status] <> 'Bounced' AND [Status] <> 'Cancelled'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Cheques_ContractId_ChequeOrder",
                table: "Cheques");

            migrationBuilder.CreateIndex(
                name: "IX_Cheques_ContractId_ChequeOrder",
                table: "Cheques",
                columns: new[] { "ContractId", "ChequeOrder" },
                unique: true,
                filter: "[Status] NOT IN ('Bounced', 'Cancelled')");
        }
    }
}
