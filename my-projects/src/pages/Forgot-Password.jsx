"use client";

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, ArrowRight, AlertCircle, Code } from "lucide-react";
import { Button } from "../components/components/ui/button";
import { Input } from "../components/components/ui/input";
import { Label } from "../components/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/components/ui/card";
import { Alert, AlertDescription } from "../components/components/ui/alert";
import LoadingSpinner from "../components/UI/LoadingSpinner";
import toast from "react-hot-toast";
import { authAPI } from "../services/api"; // Ensure this path is correct

const ForgotPasswordPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [userEmail, setUserEmail] = useState(""); // Store the email entered by the user
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    getValues, // Keep getValues if you use it elsewhere, otherwise it can be removed
  } = useForm();

  const handleSendEmail = async (data) => {
    setIsLoading(true);
    setError("root", { message: "" }); // Clear previous root errors
    try {
      const response = await authAPI.forgotPassword(data.email);
      if (response && response.data && response.data.success) {
        setEmailSent(true);
        setUserEmail(data.email); // Save the email for subsequent verification/resend
        toast.success(response.data.message || "Un code de réinitialisation a été envoyé à votre email.");
      } else {
        setError("root", { message: response?.data?.message || "Échec de l'envoi du code de réinitialisation. Veuillez réessayer." });
      }
    } catch (error) {
      setError("root", { message: error.response?.data?.message || "Une erreur inattendue est survenue lors de l'envoi de l'e-mail de réinitialisation." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (data) => {
    setIsLoading(true);
    setError("root", { message: "" }); // Clear previous root errors
    try {
      // Corrected: Pass both email and code
      const response = await authAPI.verifyCode({ email: userEmail, code: data.code });

      if (response && response.data && response.data.success) {
        toast.success(response.data.msg || "Code vérifié avec succès !");
        // Navigate to reset password page, passing email and the verified code
        navigate("/reset-password", { state: { email: userEmail, verificationCode: data.code } });
      } else {
        setError("root", { message: response?.data?.msg || "Code de vérification invalide ou expiré. Veuillez réessayer." });
      }
    } catch (error) {
      setError("root", { message: error.response?.data?.msg || "Une erreur inattendue est survenue lors de la vérification du code." });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to handle resending the code
  const handleResendCode = async () => {
    if (!userEmail) {
      toast.error("Veuillez d'abord saisir votre e-mail pour renvoyer le code.");
      setEmailSent(false); // Go back to the email input state
      return;
    }
    
    setIsLoading(true);
    setError("root", { message: "" });
    try {
      // Re-use the handleSendEmail logic with the stored userEmail
      const response = await authAPI.forgotPassword(userEmail);
      if (response && response.data && response.data.success) {
        toast.success(response.data.message || "Un nouveau code de vérification a été envoyé à votre email.");
        // No need to set emailSent to true again as it's already true
      } else {
        setError("root", { message: response?.data?.message || "Échec du renvoi du code. Veuillez réessayer." });
      }
    } catch (error) {
      setError("root", { message: error.response?.data?.message || "Une erreur inattendue est survenue lors du renvoi du code." });
    } finally {
      setIsLoading(false);
    }
  };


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
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Mot de passe oublié ?</h2>
          <p className="mt-2 text-sm text-gray-600">
            {emailSent
              ? `Un code de vérification à 5 chiffres a été envoyé à ${userEmail}.`
              : "Entrez votre adresse e-mail et nous vous enverrons un code de vérification."}
          </p>
        </div>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Réinitialiser le mot de passe</CardTitle>
            <CardDescription className="text-center">
              {emailSent
                ? "Entrez le code que vous avez reçu pour continuer."
                : "Entrez votre e-mail pour recevoir un code de vérification."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errors.root && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}

            {!emailSent ? (
              <form onSubmit={handleSubmit(handleSendEmail)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse e-mail</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Entrez votre e-mail"
                      className="pl-10"
                      {...register("email", {
                        required: "L'e-mail est requis",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Adresse e-mail invalide",
                        },
                      })}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <LoadingSpinner size="sm" color="white" />
                  ) : (
                    <>
                      Envoyer le code de vérification
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSubmit(handleVerifyCode)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Code de vérification</Label>
                  <div className="relative">
                    <Code className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="code"
                      type="text"
                      placeholder="Ex: 12345"
                      className="pl-10 text-center tracking-widest text-lg"
                      maxLength="5"
                      {...register("code", {
                        required: "Le code de vérification est requis",
                        pattern: {
                          value: /^\d{5}$/,
                          message: "Le code doit comporter 5 chiffres",
                        },
                      })}
                    />
                  </div>
                  {errors.code && <p className="text-sm text-red-600">{errors.code.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <LoadingSpinner size="sm" color="white" />
                  ) : (
                    <>
                      Vérifier le code
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
                <div className="text-center text-sm text-gray-600 w-full">
                    Vous n'avez pas reçu le code ?{" "}
                    {/* Updated Resend Code button to use handleResendCode */}
                    <button
                      type="button"
                      onClick={handleResendCode}
                      className="font-medium text-blue-600 hover:text-blue-500"
                      disabled={isLoading}
                    >
                      Renvoyer le code
                    </button>
                </div>
              </form>
            )}

            <div className="text-center text-sm text-gray-600 w-full">
              Vous vous souvenez de votre mot de passe ?{" "}
              <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
                Se connecter
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;