using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StudyGroupApi.Migrations
{
    /// <inheritdoc />
    public partial class AddRealFileUploadToGroupMaterials : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "CreatedAt",
                table: "GroupMaterials",
                newName: "UploadedAt");

            migrationBuilder.AddColumn<string>(
                name: "ContentType",
                table: "GroupMaterials",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<long>(
                name: "FileSize",
                table: "GroupMaterials",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<string>(
                name: "OriginalFileName",
                table: "GroupMaterials",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "StoredFileName",
                table: "GroupMaterials",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ContentType",
                table: "GroupMaterials");

            migrationBuilder.DropColumn(
                name: "FileSize",
                table: "GroupMaterials");

            migrationBuilder.DropColumn(
                name: "OriginalFileName",
                table: "GroupMaterials");

            migrationBuilder.DropColumn(
                name: "StoredFileName",
                table: "GroupMaterials");

            migrationBuilder.RenameColumn(
                name: "UploadedAt",
                table: "GroupMaterials",
                newName: "CreatedAt");
        }
    }
}
