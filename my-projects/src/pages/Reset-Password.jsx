"use client";

import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Lock, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "../components/components/ui/button";
import { Input } from "../components/components/ui/input";
import { Label } from "../components/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/components/ui/card";
import { Alert, AlertDescription } from "../components/components/ui/alert";
import LoadingSpinner from "../components/UI/LoadingSpinner";
import toast from "react-hot-toast";
import { authAPI } from "../services/api";

const ResetPasswordPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userEmail, setUserEmail] = useState(null);
  const [verificationCode, setVerificationCode] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    getValues,
  } = useForm();

  useEffect(() => {
    const emailFromState = location.state?.email;
    const codeFromState = location.state?.verificationCode;

    if (emailFromState && codeFromState) {
      setUserEmail(emailFromState);
      setVerificationCode(codeFromState);
    } else {
      setError("root", { message: "Accès refusé. Veuillez demander une réinitialisation de mot de passe et vérifier le code d'abord." });
    }
  }, [location.state, setError]);


  const onSubmit = async (data) => {
    setIsLoading(true);
    setError("root", { message: "" });

    if (!userEmail || !verificationCode) {
      setError("root", { message: "Vérification échouée. Veuillez redémarrer le processus de réinitialisation du mot de passe." });
      setIsLoading(false);
      return;
    }

    try {
      const response = await authAPI.resetPassword({
        email: userEmail,
        newPassword: data.newPassword,
        code: verificationCode,
      });

      if (response && response.data && response.data.msg) {
        toast.success(response.data.msg || "Votre mot de passe a été réinitialisé avec succès !");
        navigate("/login", { replace: true });
      } else {
        setError("root", { message: response?.data?.msg || "Échec de la réinitialisation du mot de passe. Le code ou l'e-mail peut être invalide/expiré." });
      }
    } catch (error) {
      setError("root", { message: error.response?.data?.msg || "Une erreur inattendue est survenue lors de la réinitialisation de votre mot de passe." });
    } finally {
      setIsLoading(false);
    }
  };

  if (!userEmail || !verificationCode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Alert variant="destructive" className="max-w-md w-full">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Accès refusé. Veuillez démarrer le processus de réinitialisation du mot de passe depuis la page {" "}
            <Link to="/forgot-password" className="font-medium text-blue-600 hover:text-blue-500">
              mot de passe oublié
            </Link>.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center space-x-2 text-2xl font-bold text-blue-600">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">E</span>
            </div>
            <span>ECommerce</span>
          </Link>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Définir un nouveau mot de passe</h2>
          <p className="mt-2 text-sm text-gray-600">
            Veuillez entrer votre nouveau mot de passe ci-dessous.
          </p>
        </div>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Nouveau mot de passe</CardTitle>
            <CardDescription className="text-center">
              Entrez et confirmez votre nouveau mot de passe.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errors.root && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Entrez le nouveau mot de passe"
                    className="pl-10 pr-10"
                    {...register("newPassword", {
                      required: "Le nouveau mot de passe est requis",
                      minLength: {
                        value: 8,
                        message: "Le mot de passe doit contenir au moins 8 caractères",
                      },
                      pattern: {
                        value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                        message: "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial",
                      },
                    })}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3 h-4 w-4 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.newPassword && <p className="text-sm text-red-600">{errors.newPassword.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmez le nouveau mot de passe</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirmez le nouveau mot de passe"
                    className="pl-10 pr-10"
                    {...register("confirmPassword", {
                      required: "Veuillez confirmer votre nouveau mot de passe",
                      validate: (value) =>
                        value === getValues("newPassword") || "Les mots de passe ne correspondent pas",
                    })}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3 h-4 w-4 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <LoadingSpinner size="sm" color="white" />
                ) : (
                  <>
                    Réinitialiser le mot de passe
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPasswordPage;