using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RealEstate.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddChequePaymentLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "PaymentId",
                table: "Cheques",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cheques_PaymentId",
                table: "Cheques",
                column: "PaymentId",
                unique: true,
                filter: "[PaymentId] IS NOT NULL AND [Status] <> 'Bounced' AND [Status] <> 'Cancelled'");

            migrationBuilder.AddForeignKey(
                name: "FK_Cheques_Payments_PaymentId",
                table: "Cheques",
                column: "PaymentId",
                principalTable: "Payments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cheques_Payments_PaymentId",
                table: "Cheques");

            migrationBuilder.DropIndex(
                name: "IX_Cheques_PaymentId",
                table: "Cheques");

            migrationBuilder.DropColumn(
                name: "PaymentId",
                table: "Cheques");
        }
    }
}
