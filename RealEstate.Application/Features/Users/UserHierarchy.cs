using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Entities;
using RealEstate.Domain.Interfaces;
using RealEstate.Shared.Helpers;
using System;
using System.Collections.Generic;
using System.Text;

namespace RealEstate.Application.Features.Users
{
    public static class UserHierarchy
    {
        // The Owner manages everyone but other owners; an Admin manages only agents and viewers.
        // Nobody manages an Owner, and the Owner role cannot be handed out by invitation.
        public static bool CanManage(UserRole actor, UserRole target) => actor switch
        {
            UserRole.Owner => target != UserRole.Owner,
            UserRole.Admin => target is UserRole.Agent or UserRole.Viewer,
            _ => false
        };

        public static bool CanManage(string? actorRole, UserRole target) =>
            Enum.TryParse<UserRole>(actorRole, out var actor) && CanManage(actor, target);
    }

    public sealed record InviteResultDto
    {
        public Guid UserId { get; init; }
        public bool DeliveredByWhatsApp { get; init; }
        public string? InvitationLink { get; init; }     // only when WhatsApp could not carry it
        public DateTime ExpiresAt { get; init; }
    }

    public sealed class InvitationDelivery(IWhatsAppService whatsApp, IFrontendLinks links)
    {
        private static readonly TimeSpan Validity = TimeSpan.FromDays(7);

        // a fresh token cancels any earlier link
        public void Issue(User user)
        {
            user.InvitationToken = SecureToken.New();
            user.InvitationExpiry = DateTime.UtcNow.Add(Validity);
        }

        // called after the save, so a failed save never sends a link to a user that doesn't exist
        public async Task<InviteResultDto> DeliverAsync(User user)
        {
            var link = links.InvitationLink(user.InvitationToken!);
            var sent = false;

            if (whatsApp.IsConfigured)
            {
                try
                {
                    await whatsApp.SendAsync(user.Phone,
                        $"مرحباً {user.FullName}، تمت دعوتك للانضمام إلى نظام عقاري. أكمل تفعيل حسابك من الرابط التالي (صالح لمدة 7 أيام):\n{link}");
                    sent = true;
                }
                catch { /* fall back to showing the link to the admin */ }
            }

            return new InviteResultDto
            {
                UserId = user.Id,
                DeliveredByWhatsApp = sent,
                InvitationLink = sent ? null : link,
                ExpiresAt = user.InvitationExpiry!.Value
            };
        }
    }
}
