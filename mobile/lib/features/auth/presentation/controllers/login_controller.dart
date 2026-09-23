import 'package:flutter/foundation.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';

class LoginController extends ChangeNotifier {
  LoginController(this._authService);

  final AuthService _authService;

  bool _carregando = false;
  String? _mensagemErro;

  bool get carregando => _carregando;
  String? get mensagemErro => _mensagemErro;

  Future<LoginResponseModel?> entrar({
    required String email,
    required String senha,
  }) async {
    if (_carregando) {
      return null;
    }

    _carregando = true;
    _mensagemErro = null;
    notifyListeners();

    try {
      return await _authService.realizarLogin(email: email, senha: senha);
    } on ApiException catch (error) {
      _mensagemErro = error.message;
      return null;
    } catch (_) {
      _mensagemErro = 'Ocorreu um erro inesperado. Tente novamente.';
      return null;
    } finally {
      _carregando = false;
      notifyListeners();
    }
  }

  void limparErro() {
    if (_mensagemErro == null) {
      return;
    }

    _mensagemErro = null;
    notifyListeners();
  }
}
