using AutoMapper;
using BodyMetrica.Features.Common;
using BodyMetrica.Features.Persistence;
using MediatR;

namespace BodyMetrica.Features.Weight.GetRecentWeightLogs;

public class GetWeightsQueryHandler(
    IUserService userService,
    IMapper mapper,
    ILogRepository<WeightLogRecord> weightLogs
) : IRequestHandler<GetWeightLogsQuery, IEnumerable<RecentWeightLogDto>>
{
    public async Task<IEnumerable<RecentWeightLogDto>> Handle(GetWeightLogsQuery request,
        CancellationToken cancellationToken)
    {
        var user = await userService.GetLoggedInUser();
        var weightLogRecords = await weightLogs.GetRecentAsync(user.ExternalId, request.RecordsCount);

        return mapper.Map<IEnumerable<RecentWeightLogDto>>(weightLogRecords);
    }
}
