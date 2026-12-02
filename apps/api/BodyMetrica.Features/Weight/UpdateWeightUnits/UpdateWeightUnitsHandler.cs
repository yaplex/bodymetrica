using BodyMetrica.Features.Common;
using MediatR;

namespace BodyMetrica.Features.Weight.UpdateWeightUnits;

public class UpdateWeightUnitsHandler(IUserService userService)
    : IRequestHandler<UpdateWeightUnitsCommand>
{
    public async Task Handle(UpdateWeightUnitsCommand command, CancellationToken cancellationToken)
    {
        var user = await userService.GetLoggedInUser();
        user.WeightUnits = command.WeightUnits;

        await userService.UpdateUser(user);
    }
}
