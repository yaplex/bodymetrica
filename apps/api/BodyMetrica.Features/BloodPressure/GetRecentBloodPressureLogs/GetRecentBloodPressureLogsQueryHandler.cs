using BodyMetrica.Features.Common;
using BodyMetrica.Features.Persistence;
using MediatR;

namespace BodyMetrica.Features.BloodPressure.GetRecentBloodPressureLogs;

public class GetRecentBloodPressureLogsQueryHandler(
    IUserService userService,
    ILogRepository<BloodPressureLogRecord> bloodPressureLogs)
    : IRequestHandler<GetRecentBloodPressureLogsQuery, IEnumerable<RecentBloodPressureLogDto>>
{
    public async Task<IEnumerable<RecentBloodPressureLogDto>> Handle(GetRecentBloodPressureLogsQuery request,
        CancellationToken cancellationToken)
    {
        var user = await userService.GetLoggedInUser();
        var records = await bloodPressureLogs.GetRecentAsync(user.ExternalId, request.RecordsCount);

        return records.Select(RecentBloodPressureLogDto.From).ToList();
    }
}
