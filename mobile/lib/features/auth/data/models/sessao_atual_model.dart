import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';

class SessaoAtualModel {
  const SessaoAtualModel({
    required this.mensagem,
    required this.usuario,
    required this.academias,
  });

  final String mensagem;
  final UsuarioAutenticadoModel usuario;
  final List<AcademiaVinculadaModel> academias;

  factory SessaoAtualModel.fromJson(Map<String, dynamic> json) {
    final message = json['message'];
    final dataJson = json['data'];

    if (message is! String || dataJson is! Map<String, dynamic>) {
      throw const FormatException('Resposta da sessão atual inválida.');
    }

    final usuarioJson = dataJson['usuario'];

    if (usuarioJson is! Map<String, dynamic>) {
      throw const FormatException('Dados do usuário autenticado inválidos.');
    }

    final academias = <AcademiaVinculadaModel>[];
    final academiasJson = dataJson['academias'];

    if (academiasJson is List) {
      for (final academiaJson in academiasJson) {
        if (academiaJson is! Map<String, dynamic>) {
          throw const FormatException('Dados de academia inválidos.');
        }

        academias.add(AcademiaVinculadaModel.fromJson(academiaJson));
      }
    }

    final academiaAtualJson = dataJson['academiaAtual'];

    if (academias.isEmpty && academiaAtualJson is Map<String, dynamic>) {
      academias.add(AcademiaVinculadaModel.fromJson(academiaAtualJson));
    }

    return SessaoAtualModel(
      mensagem: message,
      usuario: UsuarioAutenticadoModel.fromJson(usuarioJson),
      academias: List.unmodifiable(academias),
    );
  }
}
