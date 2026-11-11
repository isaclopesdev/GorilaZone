class UsuarioAutenticadoModel {
  const UsuarioAutenticadoModel({
    required this.id,
    required this.nome,
    required this.email,
    required this.status,
  });

  final String id;
  final String nome;
  final String email;
  final String status;

  factory UsuarioAutenticadoModel.fromJson(Map<String, dynamic> json) {
    return UsuarioAutenticadoModel(
      id: json['id'] as String,
      nome: json['nome'] as String,
      email: json['email'] as String,
      status: json['status'] as String,
    );
  }
}

class AcademiaVinculadaModel {
  const AcademiaVinculadaModel({
    required this.id,
    required this.nome,
    required this.slug,
    required this.status,
    required this.membroId,
    required this.papel,
    this.email,
    this.telefone,
  });

  final String id;
  final String nome;
  final String slug;
  final String status;
  final String membroId;
  final String papel;
  final String? email;
  final String? telefone;

  factory AcademiaVinculadaModel.fromJson(Map<String, dynamic> json) {
    return AcademiaVinculadaModel(
      id: json['id'] as String,
      nome: json['nome'] as String,
      slug: json['slug'] as String,
      status: json['status'] as String,
      membroId: json['membroId'] as String,
      papel: json['papel'] as String,
      email: json['email'] as String?,
      telefone: json['telefone'] as String?,
    );
  }
}

class LoginResponseModel {
  const LoginResponseModel({
    required this.mensagem,
    required this.usuario,
    required this.academias,
    required this.accessToken,
    required this.refreshToken,
    required this.refreshTokenExpiraEm,
  });

  final String mensagem;
  final UsuarioAutenticadoModel usuario;
  final List<AcademiaVinculadaModel> academias;
  final String accessToken;
  final String refreshToken;
  final DateTime refreshTokenExpiraEm;

  factory LoginResponseModel.fromJson(Map<String, dynamic> json) {
    final data = json['data'] as Map<String, dynamic>;
    final usuarioJson = data['usuario'] as Map<String, dynamic>;
    final academiasJson = data['academias'] as List<dynamic>;

    return LoginResponseModel(
      mensagem: json['message'] as String,
      usuario: UsuarioAutenticadoModel.fromJson(usuarioJson),
      academias: academiasJson
          .map(
            (academia) => AcademiaVinculadaModel.fromJson(
              academia as Map<String, dynamic>,
            ),
          )
          .toList(growable: false),
      accessToken: data['accessToken'] as String,
      refreshToken: data['refreshToken'] as String,
      refreshTokenExpiraEm: DateTime.parse(
        data['refreshTokenExpiraEm'] as String,
      ),
    );
  }
}
