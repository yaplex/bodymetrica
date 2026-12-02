namespace BodyMetrica.Features.Persistence;

public interface IRecord
{
    string Id { get; }
    string OwnerId { get; }
    bool IsValid();
}
